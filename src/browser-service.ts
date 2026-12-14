/**
 * Host-owned browser/Obscura settings and MCP registration.
 *
 * The Obscura executable is resolved from the user's own installation first,
 * then from the bundled copy extracted into DSH_HOME. A working executable is
 * registered with the host MCP manager for the plugin's lifetime.
 */

import type { Context } from '@deepseek-ai/cordis'
import { Service } from '@deepseek-ai/cordis'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { lstat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  DEFAULT_BROWSER_CONFIG, readBrowserConfig, resolveBrowserConfigPath,
  validateBrowserConfig, writeBrowserConfig, type BrowserConfig,
} from './browser-config.ts'
import {
  managedObscuraPath, resolveObscura, type ManagedObscura, type ObscuraResolution,
} from './browser-resolve.ts'
import {
  DEFAULT_OBSCURA_PACKAGE_ROOT, installBundledObscura, installedBundledObscura, readBundledManifest,
  type BundledObscuraManifest, type InstalledObscura,
} from './browser-install.ts'
import { compareVersions } from './update-sources.ts'
import type { BrowserStatusView } from './browser-contract.ts'

declare module '@deepseek-ai/cordis' {
  interface Context { aeBrowser: BrowserService }
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    'ae-browser/rejected': {}
    'ae-browser/path-unavailable': {}
    'ae-browser/install-failed': {}
  }
}

interface McpManagerLike {
  register(name: string, entry: Record<string, unknown>): () => void
  list(): Array<{ name: string; configured: boolean; status: unknown }>
  restart(name: string): Promise<void>
}

export interface BrowserServiceOptions {
  home?: string
  packageRoot?: string
  platform?: NodeJS.Platform
  arch?: string
  env?: NodeJS.ProcessEnv
  probe?: (path: string) => Promise<string | undefined>
}

function reject(
  message: string,
  code: 'ae-browser/rejected' | 'ae-browser/path-unavailable' | 'ae-browser/install-failed' = 'ae-browser/rejected',
): never {
  throw new RemoteError(code, message, {})
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function statusText(status: unknown): string {
  if (status === null || typeof status !== 'object') return 'unknown'
  const value = status as Record<string, unknown>
  const state = typeof value.state === 'string' ? value.state : 'unknown'
  const reason = typeof value.reason === 'string' ? `:${value.reason}` : ''
  return state + reason
}

async function exists(path: string): Promise<boolean> {
  try {
    return (await lstat(path)).isFile()
  } catch {
    return false
  }
}

export class BrowserService extends TypertRemoteService {
  static inject = ['typert']

  private home: string
  private readonly packageRoot: string
  private readonly platform: NodeJS.Platform
  private readonly arch: string
  private readonly env: NodeJS.ProcessEnv
  private readonly probe?: (path: string) => Promise<string | undefined>
  private config: BrowserConfig = { ...DEFAULT_BROWSER_CONFIG }
  private configPath?: string
  private configExists = false
  private bundled?: BundledObscuraManifest
  private manager?: McpManagerLike
  private registration?: () => void
  private installing = false
  private error?: string
  private readonly ready: Promise<void>
  private autoUpdate?: Promise<void>

  constructor(ctx: Context, private readonly options: BrowserServiceOptions = {}) {
    super(ctx, 'aeBrowser')
    this.home = options.home ?? process.env.DSH_HOME?.trim() ?? ''
    this.packageRoot = options.packageRoot ?? ''
    this.platform = options.platform ?? process.platform
    this.arch = options.arch ?? process.arch
    this.env = options.env ?? process.env
    this.probe = options.probe
    this.ready = this.initialize()
    this.attachManager()
    this.ctx.effect(() => async () => {
      this.registration?.()
      this.registration = undefined
      // Unload waits for a started bundled install so a remover cannot delete
      // the DSH home while extraction still holds files (Windows EBUSY).
      await this.autoUpdate?.catch(() => {})
    }, 'aeBrowser.registration()')
  }

  protected async [Service.init](): Promise<void> {
    await this.ready
  }

  private warn(message: string, ...args: unknown[]): void {
    this.ctx.logger.warn(message, ...args)
  }

  private profileHome(): string | undefined {
    try {
      const profile = (this.ctx as unknown as { get(name: string): unknown }).get('profileContext')
      const home = profile && typeof profile === 'object' ? (profile as { home?: unknown }).home : undefined
      return typeof home === 'string' && home.trim() ? home.trim() : undefined
    } catch {
      return undefined
    }
  }

  private async initialize(): Promise<void> {
    this.home = this.options.home ?? this.profileHome() ?? process.env.DSH_HOME?.trim() ?? ''
    this.configPath = resolveBrowserConfigPath(this.home)
    try {
      const loaded = await readBrowserConfig(this.configPath, (message, ...args) => this.warn(message, ...args))
      this.config = loaded.config
      this.configExists = loaded.exists
    } catch (error) {
      this.error = messageOf(error)
    }
    try {
      this.bundled = await readBundledManifest(this.options.packageRoot)
    } catch (error) {
      this.error = messageOf(error)
    }
    const pending = this.maybeAutoUpdate()
    void pending.catch(() => {})
    this.autoUpdate = pending
  }

  private attachManager(): void {
    this.ctx.inject(['mcpManager'], ready => {
      this.manager = ready.get('mcpManager') as McpManagerLike | undefined
      void this.syncRegistration()
    })
  }

  private async installed(): Promise<InstalledObscura | undefined> {
    if (!this.home) return undefined
    return installedBundledObscura(this.home, this.platform)
  }

  private async resolve(installedInput?: InstalledObscura): Promise<ObscuraResolution> {
    const installed = installedInput ?? await this.installed()
    const managed: ManagedObscura | undefined = installed
      ? { path: managedObscuraPath(this.home, installed.version, this.platform), version: installed.version }
      : undefined
    return resolveObscura({
      obscuraSource: this.config.obscuraSource,
      obscuraPath: this.config.obscuraPath,
      managed,
      platform: this.platform,
      env: this.env,
      probe: this.probe,
    })
  }

  private async maybeAutoUpdate(): Promise<void> {
    if (!this.config.autoUpdateBundled || !this.bundled || !this.home) return
    if (this.config.obscuraPath.trim()) return
    const installed = await this.installed()
    if (installed && compareVersions(installed.version, this.bundled.version) >= 0) return
    if (this.config.obscuraSource === 'user') return
    if (this.config.obscuraSource === 'auto') {
      const resolution = await this.resolve(installed)
      if (resolution.binary && resolution.binary.source !== 'bundled') return
    }
    await this.installCore()
  }

  private async installCore(): Promise<void> {
    if (this.installing || !this.bundled || !this.home) return
    this.installing = true
    try {
      await installBundledObscura({
        home: this.home,
        packageRoot: this.options.packageRoot,
        platform: this.platform,
        arch: this.arch,
        manifest: this.bundled,
        probe: this.probe,
      })
      this.error = undefined
      await this.syncRegistration()
    } catch (error) {
      this.error = messageOf(error)
      this.warn('Bundled Obscura installation failed: %s', messageOf(error))
    } finally {
      this.installing = false
    }
  }

  private managerEntry(): { configured: boolean; status: unknown } | undefined {
    try {
      return this.manager?.list().find(item => item.name === 'obscura')
    } catch {
      return undefined
    }
  }

  private async syncRegistration(): Promise<void> {
    this.registration?.()
    this.registration = undefined
    if (!this.manager || !this.config.mcpEnabled) return
    const existing = this.managerEntry()
    if (existing?.configured) return
    const resolution = await this.resolve()
    if (!resolution.binary) return
    try {
      this.registration = this.manager.register('obscura', {
        transport: 'stdio',
        command: resolution.binary.path,
        args: ['mcp'],
        env: {
          ...(this.config.allowPrivateNetwork ? { OBSCURA_ALLOW_PRIVATE_NETWORK: '1' } : {}),
          OBSCURA_SCRIPT_DEADLINE_MS: '60000',
        },
        startupTimeoutMs: 30_000,
        toolCallTimeoutMs: 120_000,
        reconnect: { enabled: true, maxAttempts: 3 },
      })
      this.error = undefined
    } catch (error) {
      this.error = messageOf(error)
      this.warn('Obscura MCP registration failed: %s', messageOf(error))
    }
  }

  private async status(): Promise<BrowserStatusView> {
    const installed = await this.installed()
    const resolution = await this.resolve(installed)
    const bundledPresent = this.bundled
      ? await exists(join(this.options.packageRoot ?? DEFAULT_OBSCURA_PACKAGE_ROOT, 'assets', 'obscura', this.bundled.asset))
      : false
    const user = resolution.checked.find(item => item.state === 'ready' && item.source !== 'bundled')
    const active = resolution.binary
    const updateAvailable = bundledPresent && this.bundled !== undefined
      && (installed === undefined || compareVersions(this.bundled.version, installed.version) > 0)
    const entry = this.managerEntry()
    return {
      config: { ...this.config },
      configPath: this.configPath,
      configExists: this.configExists,
      platform: this.platform,
      arch: this.arch,
      bundled: this.bundled ? {
        version: this.bundled.version,
        asset: this.bundled.asset,
        present: bundledPresent,
        sha256: this.bundled.sha256,
      } : undefined,
      installed: installed ? { version: installed.version, path: installed.path } : undefined,
      user: user && user.version ? { path: user.path, version: user.version, source: user.source } : undefined,
      active: active ? { path: active.path, version: active.version, source: active.source } : undefined,
      resolution: resolution.state,
      updateAvailable,
      installing: this.installing,
      mcp: {
        hostSupports: this.manager !== undefined,
        registered: this.registration !== undefined,
        configured: entry?.configured === true,
        status: entry ? statusText(entry.status) : this.registration ? 'registered' : 'not-registered',
        name: 'obscura',
      },
      error: this.error ?? resolution.error,
    }
  }

  private authorize(): void {
    if (this.ctx.invocation?.peer.principal.kind !== 'owner') {
      reject('Only the Host owner can manage browser acceptance settings')
    }
  }

  private requireConfigPath(): string {
    if (!this.configPath) reject('Browser settings path is unavailable (set DSH_HOME)', 'ae-browser/path-unavailable')
    return this.configPath
  }

  @Remote('getStatus')
  async getStatus(_request: Record<string, never> = {}): Promise<BrowserStatusView> {
    this.authorize()
    return this.status()
  }

  @Remote('saveConfig')
  async saveConfig(request: BrowserConfig): Promise<BrowserStatusView> {
    this.authorize()
    const path = this.requireConfigPath()
    let config: BrowserConfig
    try {
      config = validateBrowserConfig(request)
      await writeBrowserConfig(path, config)
    } catch (error) {
      reject(messageOf(error))
    }
    this.config = config
    this.configExists = true
    this.error = undefined
    await this.syncRegistration()
    return this.status()
  }

  @Remote('installBundled')
  async installBundled(_request: Record<string, never> = {}): Promise<BrowserStatusView> {
    this.authorize()
    if (!this.home) reject('DSH_HOME is unavailable', 'ae-browser/path-unavailable')
    await this.installCore()
    if (this.error) reject(this.error, 'ae-browser/install-failed')
    return this.status()
  }

  @Remote('restartMcp')
  async restartMcp(_request: Record<string, never> = {}): Promise<BrowserStatusView> {
    this.authorize()
    try {
      if (this.manager && this.managerEntry()) await this.manager.restart('obscura')
      else await this.syncRegistration()
    } catch (error) {
      this.error = messageOf(error)
    }
    return this.status()
  }
}
