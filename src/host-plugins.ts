/**
 * Host-only helpers for plugins whose package names moved between DSH
 * generations. Kept out of `module-runtime.ts` so the browser client never
 * bundles Node built-ins.
 */
import type { Context } from '@deepseek-ai/cordis'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

/**
 * Running Host generation as `major * 100 + minor` (0.2 => 2, 0.3 => 3).
 * Components that moved packages between generations use this to try the
 * matching implementation first; 0 means the Host cannot report its bundles.
 */
export function hostGeneration(ctx: Context): number {
  let anchor: string | undefined
  try {
    const profile = (ctx as unknown as { get(name: string): unknown }).get('profileContext') as { installAnchor?: unknown } | undefined
    if (typeof profile?.installAnchor === 'string') anchor = profile.installAnchor
  } catch {
    anchor = undefined
  }
  if (anchor !== undefined) {
    try {
      const hostRequire = createRequire(join(anchor, 'package.json'))
      for (const name of ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh']) {
        try {
          const manifest = JSON.parse(readFileSync(hostRequire.resolve(`${name}/package.json`), 'utf8')) as { version?: unknown }
          const match = typeof manifest.version === 'string' ? /^(\d+)\.(\d+)\./.exec(manifest.version) : null
          if (match) return Number(match[1]) * 100 + Number(match[2])
        } catch {
          // Try the next host package name.
        }
      }
    } catch {
      // An unusual installation anchor leaves the generation unknown.
    }
  }
  return 0
}

/** Try the package that matches the running Host generation before the other one. */
export function generationOrder(ctx: Context, official: string, legacy: string): readonly string[] {
  return hostGeneration(ctx) >= 3 ? [official, legacy] : [legacy, official]
}

type PluginMount = (plugin: unknown, config?: unknown) => PromiseLike<void> & { dispose(): Promise<void> }

/**
 * Mount the first candidate plugin package that initializes, disposing a
 * candidate whose construction failed before trying the next generation.
 */
export async function mountFirstPlugin(
  ctx: Context,
  candidates: readonly { readonly specifier: string; readonly config?: unknown }[],
): Promise<void> {
  const mount = ctx.plugin as unknown as PluginMount
  const failures: string[] = []
  for (const candidate of candidates) {
    try {
      const module = await import(candidate.specifier) as { default?: unknown }
      // Cordis accepts either a default export or a module namespace plugin.
      const plugin = module.default ?? module
      const scope = mount(plugin, candidate.config)
      try {
        await scope
        return
      } catch (error) {
        await scope.dispose().catch(() => {})
        throw error
      }
    } catch (error) {
      failures.push(`${candidate.specifier}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  throw new Error(`No usable Host plugin package (${failures.join('; ')})`)
}
