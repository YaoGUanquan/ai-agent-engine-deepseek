import { afterEach, test, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { runGate } from '../skills/ae-backend/scripts/gate.mjs'

const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })
function fixture() {
  const base = mkdtempSync(join(tmpdir(), 'upstream-artifacts-')); roots.push(base)
  const root = join(base, 'project'), artifactsRoot = join(base, 'docs')
  mkdirSync(root); mkdirSync(artifactsRoot)
  writeFileSync(join(root, 'input.txt'), 'project input')
  const checks = [{ id: 'command', required: true, kind: 'command', command: process.execPath,
    args: ['-e', "require('node:fs').writeFileSync(process.env.AE_GATE_EVIDENCE_DIR+'/cwd.txt',process.cwd())"] }]
  const manifest = { schemaVersion: 1, mode: 'repair', inputs: ['input.txt'], checks }
  writeFileSync(join(artifactsRoot, 'manifest.json'), JSON.stringify(manifest))
  const run = (extra = {}) => runGate({ root, artifactsRoot, manifestPath: 'manifest.json', outputPath: 'out/report.json', ...extra })
  return { base, root, artifactsRoot, manifest, run }
}

test('gate keeps execution and input fingerprint in project while reports and previous runs stay in artifacts root', () => {
  const { root, artifactsRoot, run } = fixture()
  const first = run()
  expect(first.status).toBe('passed')
  const evidence = resolve(artifactsRoot, first.checks[0].evidence)
  expect(readFileSync(resolve(evidence, '../cwd.txt'), 'utf8').toLowerCase()).toBe(root.toLowerCase())
  expect(existsSync(join(root, 'out'))).toBe(false)
  expect(first.workspace.files['input.txt']).toMatch(/^[a-f0-9]{64}$/)
  writeFileSync(join(artifactsRoot, 'repairs.json'), '[]')
  const second = run({ previousPath: 'out/report.json', repairsPath: 'repairs.json' })
  expect(second.previousRun).toBe(first.runId)
  writeFileSync(join(root, 'input.txt'), 'revision 2')
  expect(run().workspace.fingerprint).not.toBe(first.workspace.fingerprint)
})

test('gate rejects traversal for artifacts and project input or cwd independently', () => {
  const { artifactsRoot, manifest, run } = fixture()
  expect(() => run({ outputPath: '../escaped.json' })).toThrow()
  expect(() => run({ manifestPath: '../manifest.json' })).toThrow()
  expect(() => run({ previousPath: '../previous.json' })).toThrow()
  expect(() => run({ repairsPath: '../repairs.json' })).toThrow()
  manifest.inputs = ['../input.txt']
  writeFileSync(join(artifactsRoot, 'manifest.json'), JSON.stringify(manifest))
  expect(() => run()).toThrow()
  manifest.inputs = ['input.txt']; manifest.checks[0].cwd = '../docs'
  writeFileSync(join(artifactsRoot, 'manifest.json'), JSON.stringify(manifest))
  expect(run().checks[0].status).toBe('blocked')
})

test('gate refuses artifact and input directory links that resolve outside their respective roots', () => {
  const { base, root, artifactsRoot, manifest, run } = fixture()
  symlinkSync(base, join(artifactsRoot, 'escape'), process.platform === 'win32' ? 'junction' : 'dir')
  expect(() => run({ outputPath: 'escape/out/report.json' })).toThrow()
  symlinkSync(artifactsRoot, join(root, 'escape'), process.platform === 'win32' ? 'junction' : 'dir')
  manifest.inputs = ['escape/manifest.json']
  writeFileSync(join(artifactsRoot, 'manifest.json'), JSON.stringify(manifest))
  expect(() => run()).toThrow()
})

const gate = resolve('skills/ae-backend/scripts/gate.mjs')
const browser = resolve('skills/ae-frontend/scripts/browser.mjs')
function cli(script: string, cwd: string, args: string[], env = {}) {
  return spawnSync(process.execPath, [script, ...args], { cwd, env: { ...process.env, ...env }, encoding: 'utf8' })
}

test('gate CLI accepts external artifacts without changing project cwd', () => {
  const { root, artifactsRoot } = fixture()
  const result = cli(gate, root, ['manifest.json', 'out/report.json', '--artifacts-root', artifactsRoot])
  expect(result.status, result.stderr).toBe(0)
  expect(JSON.parse(readFileSync(join(artifactsRoot, 'out/report.json'), 'utf8')).status).toBe('passed')
})

test('browser CLI resolves scenario and output under artifacts root and preserves no-flag behavior', () => {
  const { root, artifactsRoot } = fixture()
  const fake = join(artifactsRoot, 'fake-browser.mjs')
  writeFileSync(fake, "const a=process.argv.slice(2); console.log(a.includes('--version')?'1.0.0':a.includes('snapshot')?'Saved':'ok')")
  const scenario = JSON.stringify({ tool: 'playwright', url: 'http://127.0.0.1:8787/', steps: [{ action: 'expectText', text: 'Saved' }] })
  writeFileSync(join(artifactsRoot, 'scenario.json'), scenario)
  const env = { AE_PLAYWRIGHT_CLI_BIN: fake }
  const result = cli(browser, root, ['scenario.json', 'out/browser.json', '--artifacts-root', artifactsRoot], env)
  expect(result.status, result.stderr).toBe(0)
  expect(JSON.parse(readFileSync(join(artifactsRoot, 'out/browser.json'), 'utf8')).status).toBe('passed')
  expect(existsSync(join(root, 'out'))).toBe(false)
  writeFileSync(join(root, 'scenario.json'), scenario)
  expect(cli(browser, root, ['scenario.json', 'out/browser.json'], env).status).toBe(0)
})

test('browser refuses traversal and directory-link escapes before creating output directories', () => {
  const { base, root, artifactsRoot } = fixture()
  for (const [scenario, output] of [['../scenario.json', 'out/report.json'], ['scenario.json', '../escaped/report.json']]) {
    expect(cli(browser, root, [scenario, output, '--artifacts-root', artifactsRoot]).status).toBe(2)
  }
  symlinkSync(base, join(artifactsRoot, 'escape'), process.platform === 'win32' ? 'junction' : 'dir')
  expect(cli(browser, root, ['scenario.json', 'escape/forbidden/report.json', '--artifacts-root', artifactsRoot]).status).toBe(2)
  expect(existsSync(join(base, 'forbidden'))).toBe(false)
})
