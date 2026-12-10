/**
 * User-editable Obscura/browser overlay. Host-only filesystem helpers; the
 * browser half receives the resolved values through the aeBrowser remote.
 */

import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

export type BrowserProvider = 'auto' | 'obscura' | 'slipwing' | 'playwright'
export type ObscuraSource = 'auto' | 'user' | 'bundled'

export interface BrowserConfig {
  version: 1
  provider: BrowserProvider
  obscuraSource: ObscuraSource
  obscuraPath: string
  allowPrivateNetwork: boolean
  mcpEnabled: boolean
  autoUpdateBundled: boolean
}

export const DEFAULT_BROWSER_CONFIG: BrowserConfig = {
  version: 1,
  provider: 'auto',
  obscuraSource: 'auto',
  obscuraPath: '',
  allowPrivateNetwork: true,
  mcpEnabled: true,
  autoUpdateBundled: true,
}

export class BrowserConfigError extends Error {}

const PROVIDERS: readonly BrowserProvider[] = ['auto', 'obscura', 'slipwing', 'playwright']
const SOURCES: readonly ObscuraSource[] = ['auto', 'user', 'bundled']

function record(value: unknown): Record<string, unknown> | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined
  return value as Record<string, unknown>
}

/** Validate a complete overlay document; unknown fields are ignored. */
export function validateBrowserConfig(raw: unknown): BrowserConfig {
  const value = record(raw)
  if (!value) throw new BrowserConfigError('Browser configuration must be a JSON object')
  if (value.version !== 1) throw new BrowserConfigError('Browser configuration version must be 1')
  const provider = value.provider ?? DEFAULT_BROWSER_CONFIG.provider
  if (!PROVIDERS.includes(provider as BrowserProvider)) throw new BrowserConfigError('Invalid browser provider')
  const obscuraSource = value.obscuraSource ?? DEFAULT_BROWSER_CONFIG.obscuraSource
  if (!SOURCES.includes(obscuraSource as ObscuraSource)) throw new BrowserConfigError('Invalid Obscura source')
  const obscuraPath = value.obscuraPath ?? ''
  if (typeof obscuraPath !== 'string' || obscuraPath.length > 4096) {
    throw new BrowserConfigError('Invalid Obscura path')
  }
  const flag = (name: keyof BrowserConfig, fallback: boolean): boolean => {
    const item = value[name]
    if (item === undefined) return fallback
    if (typeof item !== 'boolean') throw new BrowserConfigError(`Invalid ${name} flag`)
    return item
  }
  return {
    version: 1,
    provider: provider as BrowserProvider,
    obscuraSource: obscuraSource as ObscuraSource,
    obscuraPath: obscuraPath.trim(),
    allowPrivateNetwork: flag('allowPrivateNetwork', DEFAULT_BROWSER_CONFIG.allowPrivateNetwork),
    mcpEnabled: flag('mcpEnabled', DEFAULT_BROWSER_CONFIG.mcpEnabled),
    autoUpdateBundled: flag('autoUpdateBundled', DEFAULT_BROWSER_CONFIG.autoUpdateBundled),
  }
}

/** `$DSH_HOME/ai-agent-engine/browser.json`, or undefined without a home. */
export function resolveBrowserConfigPath(home?: string): string | undefined {
  const root = home?.trim() || process.env.DSH_HOME?.trim()
  if (!root) return undefined
  return join(root, 'ai-agent-engine', 'browser.json')
}

/** Read the overlay. ENOENT means defaults; other errors reject so the editor
 * cannot overwrite unreadable saved data. */
export async function readBrowserConfig(
  path: string | undefined,
  warn: (message: string, ...args: unknown[]) => void = () => undefined,
): Promise<{ config: BrowserConfig; exists: boolean; path?: string }> {
  if (!path) return { config: { ...DEFAULT_BROWSER_CONFIG }, exists: false }
  let text: string
  try {
    text = await readFile(path, 'utf8')
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT') return { config: { ...DEFAULT_BROWSER_CONFIG }, exists: false, path }
    warn('Failed to read browser overlay at %s (%s); refusing editor load', path, code ?? 'error')
    throw error
  }
  try {
    return { config: validateBrowserConfig(JSON.parse(text)), exists: true, path }
  } catch (error) {
    warn('Invalid browser overlay at %s (%s); refusing editor load', path,
      error instanceof Error ? error.message : error)
    throw error
  }
}

/** Persist atomically (temp + rename); validate before touching the file. */
export async function writeBrowserConfig(path: string, raw: unknown): Promise<BrowserConfig> {
  const config = validateBrowserConfig(raw)
  await mkdir(dirname(path), { recursive: true, mode: 0o700 })
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`
  const payload = `${JSON.stringify(config, null, 2)}\n`
  try {
    await writeFile(temporary, payload, { mode: 0o600, flag: 'wx' })
    await rename(temporary, path)
  } catch (error) {
    try { await unlink(temporary) } catch { /* ignore cleanup */ }
    throw error
  }
  return config
}
