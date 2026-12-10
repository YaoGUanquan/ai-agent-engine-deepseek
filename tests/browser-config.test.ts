import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  BrowserConfigError, DEFAULT_BROWSER_CONFIG, readBrowserConfig, resolveBrowserConfigPath,
  validateBrowserConfig, writeBrowserConfig,
} from '../src/browser-config.ts'

const directories: string[] = []
afterEach(async () => {
  await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

describe('browser overlay', () => {
  it('prefers the supplied home over the process environment', () => {
    const previous = process.env.DSH_HOME
    process.env.DSH_HOME = '/env/home'
    try {
      expect(resolveBrowserConfigPath('/profile/home')).toBe(join('/profile/home', 'ai-agent-engine', 'browser.json'))
      expect(resolveBrowserConfigPath('')).toBe(join('/env/home', 'ai-agent-engine', 'browser.json'))
    } finally {
      if (previous === undefined) delete process.env.DSH_HOME
      else process.env.DSH_HOME = previous
    }
  })

  it('fills defaults while rejecting invalid providers and flags', () => {
    expect(validateBrowserConfig({ version: 1 })).toEqual(DEFAULT_BROWSER_CONFIG)
    expect(() => validateBrowserConfig({ version: 1, provider: 'chrome' })).toThrow(BrowserConfigError)
    expect(() => validateBrowserConfig({ version: 1, mcpEnabled: 'yes' })).toThrow(BrowserConfigError)
    expect(() => validateBrowserConfig({ version: 2 })).toThrow(BrowserConfigError)
  })

  it('writes and reads an atomic overlay', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'ae-browser-config-'))
    directories.push(directory)
    const path = join(directory, 'browser.json')
    const config = { ...DEFAULT_BROWSER_CONFIG, obscuraSource: 'bundled' as const, autoUpdateBundled: false }
    await writeBrowserConfig(path, config)
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual(config)
    await expect(readBrowserConfig(path)).resolves.toEqual({ config, exists: true, path })
  })

  it('treats a missing overlay as defaults and rejects corrupt JSON', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'ae-browser-config-'))
    directories.push(directory)
    const path = join(directory, 'browser.json')
    await expect(readBrowserConfig(path)).resolves.toEqual({ config: DEFAULT_BROWSER_CONFIG, exists: false, path })
    await import('node:fs/promises').then(({ writeFile }) => writeFile(path, '{'))
    await expect(readBrowserConfig(path)).rejects.toThrow()
  })
})
