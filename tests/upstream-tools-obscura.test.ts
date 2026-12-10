import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { obscura, verifyBrowser } from '../skills/ae-e2e-test/scripts/browser.mjs'

const directories: string[] = []
const originalConfig = process.env.AE_BROWSER_CONFIG
afterEach(async () => {
  process.env.AE_BROWSER_CONFIG = originalConfig
  delete process.env.FAKE_MCP_EXIT
  await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'ae-obscura-browser-'))
  directories.push(root)
  const binary = join(root, 'obscura.exe')
  await writeFile(binary, 'fixture')
  process.env.AE_BROWSER_CONFIG = join(root, 'missing-browser.json')
  return { root, binary }
}

const server = new URL('./fixtures/obscura-mcp.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

describe('Obscura browser provider', () => {
  it('drives the MCP server and writes screenshots for the gate report', async () => {
    const { root, binary } = await fixture()
    const outputDir = join(root, 'evidence')
    await mkdir(outputDir, { recursive: true })
    const report = await verifyBrowser({
      tool: 'obscura',
      url: 'http://127.0.0.1:8787/',
      syntheticEvidence: true,
      outputDir,
      steps: [
        { action: 'expectText', text: 'Saved' },
        { action: 'fill', target: 'input[name=title]', value: 'Fixture' },
        { action: 'click', target: 'button[type=submit]' },
        { action: 'screenshot', name: 'saved.png' },
      ],
    }, {
      obscura: (config: Record<string, unknown>) => obscura(
        { ...config, obscuraPath: binary },
        { command: process.execPath, args: [server] },
      ),
    }) as any
    expect(report.status).toBe('passed')
    expect(report.tool).toMatchObject({ name: 'obscura', version: '0.2.8' })
    expect(report.steps.map((step: any) => step.status)).toEqual(['passed', 'passed', 'passed', 'passed'])
    expect((await readFile(join(outputDir, 'saved.png'))).subarray(1, 4).toString()).toBe('PNG')
  })

  it('falls back after a failed Obscura startup but keeps an explicit request blocked', async () => {
    const { root, binary } = await fixture()
    const fallback = { name: 'slipwing', version: '0.5.0', open() {}, snapshot: () => 'Saved', close() {} }
    const scenario = { url: 'http://127.0.0.1:8787/', steps: [{ action: 'expectText', text: 'Saved' }] }
    process.env.FAKE_MCP_EXIT = '1'
    const auto = await verifyBrowser(scenario, {
      obscura: (config: Record<string, unknown>) => obscura(
        { ...config, obscuraPath: binary },
        { command: process.execPath, args: [server] },
      ),
      slipwing: () => fallback,
    }) as any
    expect(auto.status).toBe('passed')
    expect(auto.tool.name).toBe('slipwing')
    expect(auto.startup).toContainEqual({ tool: 'obscura', status: 'launch-failed' })

    const explicit = await verifyBrowser({ ...scenario, tool: 'obscura' }, {
      obscura: (config: Record<string, unknown>) => obscura(
        { ...config, obscuraPath: binary },
        { command: process.execPath, args: [server] },
      ),
    }) as any
    expect(explicit.status).toBe('blocked')
    expect(explicit.startup).toContainEqual({ tool: 'obscura', status: 'launch-failed' })
    void root
  })
})
