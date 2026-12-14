import { readFileSync, readdirSync, existsSync, realpathSync, statSync } from 'node:fs'
import { resolve, dirname, relative, isAbsolute } from 'node:path'
import assert from 'node:assert/strict'
import { parseDocument } from 'yaml'
import semver from 'semver'
import { builtinModules } from 'node:module'

const editorDependencies = {
  'assets/editor/vite.config.mjs': ['@vitejs/plugin-vue'],
  'assets/editor/src/main.mjs': ['vue'],
  'assets/editor/src/useEditor.mjs': ['vue'],
  'assets/editor/core/extensions.mjs': ['parse5'],
  'assets/editor/core/workspace.mjs': ['qrcode-generator'],
  'assets/editor/scripts/export.mjs': ['fflate', 'playwright'],
}
const lintDependencies = {
  'assets/lint/eslint/eslint.config.mjs': ['@typescript-eslint/parser', 'vue-eslint-parser'],
}
function contained(root, target) {
  const path = relative(root, realpathSync(target))
  return path !== '..' && !path.startsWith('../') && !path.startsWith('..\\') && !isAbsolute(path)
}

const expected = ['ae-grill', 'ae-spec', 'ae-frontend', 'ae-backend', 'ae-unit-test', 'ae-integration-test', 'ae-e2e-test', 'ae-e2e-suite'].sort()
assert.deepEqual(readdirSync('skills').sort(), expected)
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
// Installing a private copy shadows built-in preset rows on newer Hosts.
assert.ok(!pkg.dependencies['@deepseek-ai/dsh-agent-preset'])
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
assert.equal(pkg.license, 'GPL-2.0-only')
assert.equal(pkg.version, lock.version)
assert.equal(pkg.version, lock.packages[''].version)
assert.ok(readFileSync('README.md', 'utf8').includes(`github:YaoGUanquan/ai-agent-engine-deepseek#v${pkg.version}`))
assert.ok(readFileSync('CHANGELOG.md', 'utf8').includes(`## ${pkg.version} -`))
assert.equal(pkg.engines.dsh, '>=0.2.1-rc.5')
assert.deepEqual(lock.packages[''].engines, pkg.engines)
assert.deepEqual(lock.packages[''].peerDependencies, pkg.peerDependencies)
// Host verification metadata is separate from the supported library window.
// Peers accept both the 0.2.x and 0.3.x Host generations; the experimental
// Team fallbacks only exist on the 0.2.x line.
const hostDshRange = '>=0.2.1-rc.5 <0.4.0-0'
const fallbackDshRange = '>=0.2.1-rc.5 <0.3.0-0'
const developmentDshVersion = '0.3.0-rc.1'
// The inlined team-UI fallback is built against the 0.2.x client module table.
const clientFallbackPins = { '@deepseek-ai/dsh-experimental-client-ui-agent-team': '0.2.2-rc.1' }
for (const [name, range] of Object.entries(pkg.peerDependencies)) {
  if (name.startsWith('@deepseek-ai/dsh-')) assert.equal(range, hostDshRange)
}
const verifiedRuntimes = ['0.2.1-rc.5', '0.2.2-rc.1', '0.3.0-rc.1']
assert.deepEqual(pkg.dsh.compatibility.verifiedRuntimes, verifiedRuntimes)
assert.equal(pkg.dsh.compatibility.verifiedThrough, verifiedRuntimes.at(-1))
for (const runtime of verifiedRuntimes) assert.ok(semver.satisfies(runtime, pkg.engines.dsh, { includePrerelease: true }))
assert.deepEqual(lock.packages[''].dependencies, pkg.dependencies)
for (const [name, range] of Object.entries(pkg.dependencies)) {
  if (name.startsWith('@deepseek-ai/dsh-')) {
    assert.equal(range, clientFallbackPins[name] ?? fallbackDshRange)
    assert.ok(semver.satisfies(lock.packages[`node_modules/${name}`].version, range))
  }
}
for (const [name, version] of Object.entries(pkg.devDependencies)) {
  if (!name.startsWith('@deepseek-ai/dsh-')) continue
  assert.equal(version, developmentDshVersion)
  assert.equal(lock.packages[`node_modules/${name}`].version, version)
}
assert.ok(!pkg.files.some(path => path.startsWith('.harness')))
const patch = parseDocument(readFileSync('cordis.patch.yml', 'utf8'), { uniqueKeys: true })
assert.equal(patch.errors.length, 0)
const publicPaths = ['src', 'tools', 'prompts', 'compat', 'tests', 'README.md', 'CHANGELOG.md', 'NOTICE.md', 'LICENSE', 'package.json', 'package-lock.json', 'cordis.patch.yml']
if (existsSync('lib')) publicPaths.push('lib')
while (publicPaths.length) {
  const path = publicPaths.pop()
  if (statSync(path).isDirectory()) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      assert.ok(!entry.isSymbolicLink(), `Linked public resource: ${path}/${entry.name}`)
      publicPaths.push(`${path}/${entry.name}`)
    }
    continue
  }
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(readFileSync(path))
  assert.ok(!text.includes('\uFFFD') && text.charCodeAt(0) !== 0xFEFF, `Invalid public text encoding: ${path}`)
  assert.ok(!/(?:[A-Z]:[\\/](?:Users|codes)[\\/]|sk-[a-zA-Z0-9]{24,})/.test(text), `Private path or credential in public content: ${path}`)
}
for (const name of expected) {
  const root = resolve('skills', name)
  const pending = [root]
  while (pending.length) {
    const directory = pending.pop()
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const file = resolve(directory, entry.name)
      assert.ok(!entry.isSymbolicLink(), `Linked skill resource: ${file}`)
      if (entry.isDirectory()) { pending.push(file); continue }
      const text = readFileSync(file, 'utf8')
      assert.ok(!text.includes('\uFFFD') && text.charCodeAt(0) !== 0xFEFF, `Invalid UTF-8: ${file}`)
      assert.ok(!/\b(?:spawn_agent|request_user_input|AskUserQuestion|subagent_type)\b/.test(text), `Foreign host syntax: ${file}`)
      assert.ok(!/(?:[A-Z]:\\(?:Users|codes)|sk-[a-zA-Z0-9]{24,})/.test(text), `Private path or credential: ${file}`)
      for (const match of file.endsWith('.md') ? text.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g) : []) {
        if (/^(?:https?:|#)/.test(match[1])) continue
        const target = resolve(dirname(file), decodeURIComponent(match[1].split('#')[0]))
        const path = relative(root, target)
        assert.ok(!path.startsWith('..') && !isAbsolute(path) && existsSync(target), `Broken or escaping resource: ${file}: ${match[1]}`)
        assert.ok(contained(root, target), `Linked resource escapes skill: ${file}`)
      }
      if (/\.(?:mjs|cjs|js)$/.test(file)) {
        const label = relative(root, file).replaceAll('\\', '/')
        for (const match of text.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*|\bnew\s+URL\s*\(\s*)['"]([^'"]+)['"]/g)) {
          const dependency = match[1]
          if (dependency.startsWith('.')) {
            const target = resolve(dirname(file), dependency)
            assert.ok(existsSync(target) && contained(root, target), `Missing or escaping script dependency: ${file}: ${dependency}`)
          } else {
            assert.ok(builtinModules.includes(dependency.replace(/^node:/, ''))
              || (name === 'ae-spec' && editorDependencies[label]?.includes(dependency))
              || (name === 'ae-frontend' && lintDependencies[label]?.includes(dependency)), `Undeclared script dependency: ${file}: ${dependency}`)
          }
        }
      }
    }
  }
  const text = readFileSync(resolve(root, 'SKILL.md'), 'utf8')
  const metadata = parseDocument(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '')
  assert.equal(metadata.errors.length, 0)
  assert.equal(metadata.toJS().name, name)
  assert.ok(existsSync(resolve(root, 'references/teammate.md')))
}
assert.ok(!pkg.files.some(path => path.endsWith('.patch') || path === 'compat/'))
const editorRoot = resolve('skills/ae-spec/assets/editor')
const editorPackage = JSON.parse(readFileSync(resolve(editorRoot, 'package.json'), 'utf8'))
const editorLock = JSON.parse(readFileSync(resolve(editorRoot, 'dependency-lock.json'), 'utf8'))
assert.deepEqual(editorLock.packages[''].dependencies, editorPackage.dependencies)
assert.deepEqual(editorLock.packages[''].devDependencies, editorPackage.devDependencies)
for (const [name, version] of Object.entries({ ...editorPackage.dependencies, ...editorPackage.devDependencies })) {
  assert.equal(editorLock.packages[`node_modules/${name}`].version, version)
}
const obscuraManifest = JSON.parse(readFileSync('assets/obscura/manifest.json', 'utf8'))
assert.equal(obscuraManifest.schemaVersion, 1)
assert.equal(obscuraManifest.platform, 'win32-x64')
assert.match(obscuraManifest.asset, /^[a-z0-9._-]+\.zip$/i)
assert.match(obscuraManifest.sha256, /^[a-f0-9]{64}$/i)
assert.ok(obscuraManifest.size > 0)
assert.ok(existsSync('assets/obscura/LICENSE'))
const obscuraZip = resolve('assets', 'obscura', obscuraManifest.asset)
if (existsSync(obscuraZip)) assert.equal(statSync(obscuraZip).size, obscuraManifest.size)
console.log('Validated version, eight skills, lint assets, Obscura manifest, script closure, template lock, public content and plugin-only package contents.')
