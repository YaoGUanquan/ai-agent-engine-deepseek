import { Context } from '@deepseek-ai/cordis'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_BROWSER_CONFIG } from '../src/browser-config.ts'
import { BrowserService } from '../src/browser-service.ts'

const directories: string[] = []
afterEach(async () => {
  await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

function context(): Context {
  const ctx = new Context()
  Object.assign(ctx, {
    invocation: { peer: { principal: { kind: 'owner' } } },
    logger: Object.assign(vi.fn(), { warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
  })
  return ctx
}

async function setup(withManager = true) {
  const root = await mkdtemp(join(tmpdir(), 'ae-browser-service-'))
  directories.push(root)
  const home = join(root, 'home')
  const packageRoot = join(root, 'package')
  const binary = join(root, 'obscura.exe')
  await writeFile(binary, 'fixture')
  const disposers: Array<() => void> = []
  const manager = {
    entries: [] as Array<{ name: string; configured: boolean; status: unknown }>,
    register: vi.fn((_name: string, _entry: Record<string, unknown>) => {
      const dispose = vi.fn()
      disposers.push(dispose)
      return dispose
    }),
    list: vi.fn(() => manager.entries),
    restart: vi.fn(async () => undefined),
  }
  const ctx = context()
  if (withManager) Object.assign(ctx, { mcpManager: manager })
  const service = new BrowserService(ctx, {
    home, packageRoot, platform: 'win32', arch: 'x64', env: {}, probe: async () => '0.2.8',
  })
  await (service as unknown as { ready: Promise<void> }).ready
  if (withManager) (service as unknown as { manager: typeof manager }).manager = manager
  return { ctx, service, manager, home, root, binary, disposers }
}

describe('browser settings service', () => {
  it('reports the user installation and registers the MCP server', async () => {
    const { ctx, service, manager, binary, root } = await setup()
    try {
      const saved = await service.saveConfig({
        ...DEFAULT_BROWSER_CONFIG, obscuraPath: binary, mcpEnabled: true,
      })
      expect(saved.active).toMatchObject({ path: binary, version: '0.2.8', source: 'configured' })
      expect(saved.mcp.registered).toBe(true)
      expect(manager.register).toHaveBeenCalledWith('obscura', expect.objectContaining({
        transport: 'stdio', command: binary, args: ['mcp'],
      }))
      const path = join(root, 'home', 'ai-agent-engine', 'browser.json')
      expect(JSON.parse(await readFile(path, 'utf8'))).toMatchObject({ obscuraPath: binary })
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('uses the Host profile home when DSH_HOME is not exported', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ae-browser-profile-home-'))
    directories.push(root)
    const profileHome = join(root, 'profile-home')
    const ctx = context()
    ctx.provide('profileContext', { home: profileHome })
    const service = new BrowserService(ctx, {
      packageRoot: join(root, 'package'), platform: 'win32', arch: 'x64', env: {}, probe: async () => undefined,
    })
    try {
      const status = await service.getStatus({})
      expect(status.configPath).toBe(join(profileHome, 'ai-agent-engine', 'browser.json'))
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('keeps settings available when the Host has no MCP manager', async () => {
    const { ctx, service } = await setup(false)
    try {
      const status = await service.getStatus({})
      expect(status.mcp.hostSupports).toBe(false)
      expect(status.mcp.registered).toBe(false)
    } finally {
      await ctx.fiber.dispose()
    }
  })
})
