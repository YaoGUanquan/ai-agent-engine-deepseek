import { afterEach, test, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../skills/ae-spec/scripts/init.mjs', import.meta.url))
const owned: string[] = []
const temp = () => { const path = mkdtempSync(join(tmpdir(), 'ae-prototype-init-')); owned.push(path); return path }
afterEach(() => { for (const path of owned.splice(0)) rmSync(path, { recursive: true, force: true }) })
const run = (cwd: string, ...args: string[]) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', timeout: 15_000 })

test('preserves upstream positional CLI, title default and complete lock metadata', () => {
  const cwd = temp()
  const result = run(cwd, 'order-review', '订单审核')
  expect(result.status, result.stderr).toBe(0)
  const root = join(realpathSync(cwd), 'ae', 'spec', 'order-review')
  expect(result.stdout.trim()).toBe(root)
  expect(JSON.parse(readFileSync(join(root, 'spec.json'), 'utf8')).title).toBe('订单审核')
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'))
  expect(lock.packages[''].dependencies).toEqual(pkg.dependencies)
  expect(lock.packages[''].devDependencies).toEqual(pkg.devDependencies)
  expect(existsSync(join(root, 'src', 'Editor.vue'))).toBe(true)
  expect(existsSync(join(root, 'core', 'catalog-index.json'))).toBe(true)
  const ignored = readFileSync(join(root, '.gitignore'), 'utf8').trim().split(/\r?\n/)
  expect(ignored).toEqual(['node_modules/', 'dist/', '.editor-dist/', '.catalog-trust.json', '.approval.json'])
  expect(existsSync(join(root, 'gitignore.template'))).toBe(false)
  expect(run(cwd, 'default-title').status).toBe(0)
  expect(JSON.parse(readFileSync(join(cwd, 'ae/spec/default-title/spec.json'), 'utf8')).title).toBe('default-title')
})

test('accepts an external output parent before or after positional arguments without repository output', () => {
  const cwd = temp(), external = join(temp(), '文档 原型')
  expect(run(cwd, '--output-root', external, 'review', '审核').status).toBe(0)
  expect(run(cwd, 'second', '--output-root', external).status).toBe(0)
  expect(existsSync(join(external, 'review', 'spec.json'))).toBe(true)
  expect(existsSync(join(external, 'second', 'spec.json'))).toBe(true)
  expect(existsSync(join(cwd, 'ae'))).toBe(false)
  expect(run(cwd, 'relative', '--output-root', 'relative-parent').status).toBe(0)
  expect(existsSync(join(cwd, 'relative-parent/relative/spec.json'))).toBe(true)
})

test('refuses existing workspaces without changing user content', () => {
  const cwd = temp(), output = join(cwd, 'external')
  expect(run(cwd, 'review', '--output-root', output).status).toBe(0)
  const file = join(output, 'review', 'spec.json')
  writeFileSync(file, 'user-owned content')
  const result = run(cwd, 'review', 'new title', '--output-root', output)
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('工作区已存在')
  expect(readFileSync(file, 'utf8')).toBe('user-owned content')
  mkdirSync(join(output, 'empty'))
  expect(run(cwd, 'empty', '--output-root', output).status).toBe(1)
})

test('resolves real output parents and refuses workspace links', () => {
  const cwd = temp(), actual = temp(), alias = join(cwd, 'alias')
  symlinkSync(actual, alias, process.platform === 'win32' ? 'junction' : 'dir')
  const result = run(cwd, 'review', '--output-root', alias)
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout.trim()).toBe(join(realpathSync(actual), 'review'))
  const protectedRoot = temp()
  writeFileSync(join(protectedRoot, 'keep.txt'), 'keep')
  symlinkSync(protectedRoot, join(actual, 'linked'), process.platform === 'win32' ? 'junction' : 'dir')
  expect(run(cwd, 'linked', '--output-root', alias).status).toBe(1)
  expect(readFileSync(join(protectedRoot, 'keep.txt'), 'utf8')).toBe('keep')
  expect(existsSync(join(protectedRoot, 'spec.json'))).toBe(false)
})

test.each([['../escape'], ['bad/name'], ['name', '--output-root'], ['name', '--wat'], ['name', '--output-root', 'x', '--output-root', 'y'], ['name', 'title', 'extra']])('rejects invalid CLI %j', (...args) => {
  const cwd = temp()
  expect(run(cwd, ...args).status).toBe(1)
  expect(existsSync(resolve(cwd, 'ae'))).toBe(false)
})
