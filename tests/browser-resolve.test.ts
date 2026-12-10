import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { resolveObscura } from '../src/browser-resolve.ts'

const directories: string[] = []
afterEach(async () => {
  await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

async function binary(name = 'obscura.exe'): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'ae-obscura-'))
  directories.push(directory)
  const path = join(directory, name)
  await writeFile(path, 'fixture')
  return path
}

describe('Obscura resolution', () => {
  it('prefers an explicit user path and reports its version', async () => {
    const path = await binary()
    const result = await resolveObscura({ obscuraSource: 'auto', obscuraPath: path, probe: async () => '0.2.8' })
    expect(result.state).toBe('ready')
    expect(result.binary).toMatchObject({ path, version: '0.2.8', source: 'configured' })
  })

  it('fails closed for a missing explicit path instead of falling back', async () => {
    const result = await resolveObscura({
      obscuraSource: 'auto',
      obscuraPath: join(tmpdir(), 'missing-obscura.exe'),
      managed: { path: await binary(), version: '0.2.8' },
      probe: async () => '0.2.8',
    })
    expect(result.state).toBe('configured-invalid')
    expect(result.binary).toBeUndefined()
  })

  it('uses PATH before the bundled copy and honours user-only mode', async () => {
    const path = await binary()
    const directory = join(path, '..')
    const fromPath = await resolveObscura({
      obscuraSource: 'auto', pathEnv: directory, probe: async () => '0.2.8',
    })
    expect(fromPath.binary).toMatchObject({ path, source: 'path' })
    const userOnly = await resolveObscura({
      obscuraSource: 'user', pathEnv: '', managed: { path: await binary(), version: '0.2.8' }, probe: async () => '0.2.8',
    })
    expect(userOnly.state).toBe('missing')
  })

  it('rejects an outdated executable and falls back to the bundled copy in auto mode', async () => {
    const old = await binary('obscura.exe')
    const bundled = await binary('obscura.exe')
    const result = await resolveObscura({
      obscuraSource: 'auto', pathEnv: join(old, '..'), managed: { path: bundled, version: '0.2.8' },
      probe: async path => path === bundled ? '0.2.8' : '0.2.1',
    })
    expect(result.state).toBe('ready')
    expect(result.binary).toMatchObject({ path: bundled, source: 'bundled' })
    expect(result.checked.some(item => item.state === 'outdated')).toBe(true)
  })
})
