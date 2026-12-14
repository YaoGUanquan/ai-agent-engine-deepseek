import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const outdir = process.env.AE_BUILD_OUTDIR || 'lib'
await mkdir(outdir, { recursive: true })
await build({
  entryPoints: ['src/index.ts', 'src/engineering.ts'], outdir, bundle: true,
  format: 'esm', platform: 'node', target: 'node24', packages: 'external',
})
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const baseline = ['react', 'react-dom', 'react/jsx-runtime', '@deepseek-ai/cordis', '@deepseek-ai/dsh-client-store', '@deepseek-ai/dsh-client-ui-slots', '@deepseek-ai/dsh-client-ui-primitives']
// The Host's team client moved out of the experimental namespace in 0.3.0.
// The inlined fallback is only mounted when the Host configures no team client
// row; keep the experimental bundle it was tested against, and accept the
// official one where only that package is installed.
const teamClientIds = [
  '@deepseek-ai/dsh-experimental-client-ui-agent-team',
  '@deepseek-ai/dsh-client-ui-agent-team',
]

/** Resolve the first installed team client bundle for the current Host generation. */
function resolveTeamClient() {
  for (const id of teamClientIds) {
    try {
      return fileURLToPath(import.meta.resolve(`${id}/client`))
    } catch {
      // Try the next supported generation.
    }
  }
  throw new Error(`Cannot resolve a Harness Team client bundle (tried ${teamClientIds.join(', ')})`)
}

await build({
  entryPoints: ['src/client.tsx'], outfile: join(outdir, 'client.js'), bundle: true,
  format: 'cjs', platform: 'browser', target: 'es2022',
  // The browser artifact ships to every profile; keep its transfer size bounded.
  minify: true,
  // Preserve bundled string values without multiline trailing whitespace.
  supported: { 'template-literal': false },
  external: [...baseline, ...pkg.dsh.client.external],
  plugins: [{
    name: 'harness-team-client',
    setup(builder) {
      builder.onResolve({ filter: /^ae-team-client$/ }, () => ({
        path: 'agent-team-client',
        namespace: 'harness-client',
      }))
      builder.onLoad({ filter: /.*/, namespace: 'harness-client' }, () => {
        // Official bundles register a lazy CJS factory, rather than exporting ESM.
        // Capture only the registration at build time; execute its body inside our feature scope.
        const registrations = []
        const path = resolveTeamClient()
        runInNewContext(readFileSync(path, 'utf8'), {
          window: { __ModuleLoader__: { load: registration => registrations.push(registration) } },
        }, { timeout: 1000 })
        const [registration] = registrations
        if (registrations.length !== 1 || !teamClientIds.includes(registration?.id)
          || typeof registration.factory !== 'function') throw new Error('Unsupported Harness Team client bundle')
        // Wrap the plugin in a named export so CJS/ESM interop cannot turn the
        // plugin object into a nested module default.
        return { contents: `module.exports = { aeTeamPlugin: (${registration.factory.toString()})(require) };`, loader: 'js' }
      })
    },
  }],
  banner: { js: 'window.__ModuleLoader__.load({id:"ai-agent-engine-deepseek",factory:(require)=>{var module={exports:{}};var exports=module.exports;' },
  footer: { js: 'return module.exports;}});' },
})
for (const face of ['host', 'client']) {
  const result = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '--declaration', '--emitDeclarationOnly', '--noEmit', 'false', '--allowImportingTsExtensions', '--outDir', outdir, '--rootDir', 'src', '-p', `tsconfig.${face}.json`], { stdio: 'inherit' })
  if (result.status !== 0) process.exit(result.status ?? 1)
}
await import('./check-size.mjs')
