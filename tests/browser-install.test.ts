import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  installBundledObscura, installedBundledObscura, type BundledObscuraManifest,
} from '../src/browser-install.ts'

const directories: string[] = []
afterEach(async () => {
  await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

async function fixture(entries = ['obscura.exe']) {
  const root = await mkdtemp(join(tmpdir(), 'ae-obscura-install-'))
  directories.push(root)
  const home = join(root, 'home')
  const packageRoot = join(root, 'package')
  await mkdir(join(packageRoot, 'assets', 'obscura'), { recursive: true })
  const zip = Buffer.from('fixture-zip')
  const manifest: BundledObscuraManifest = {
    schemaVersion: 1, platform: 'win32-x64', version: '0.2.8',
    asset: 'obscura-x86_64-windows-0.2.8.zip', size: zip.length,
    sha256: createHash('sha256').update(zip).digest('hex'),
    source: 'https://example.test/obscura', license: 'Apache-2.0',
  }
  await writeFile(join(packageRoot, 'assets', 'obscura', manifest.asset), zip)
  return { home, packageRoot, manifest, entries }
}

describe('bundled Obscura install', () => {
  it('verifies, extracts, probes and records the installed copy atomically', async () => {
    const { home, packageRoot, manifest, entries } = await fixture()
    const installed = await installBundledObscura({
      home, packageRoot, manifest,
      listEntries: async () => entries,
      extract: async (_zip, target) => writeFile(join(target, 'obscura.exe'), 'exe'),
      probe: async () => '0.2.8',
    })
    expect(installed.version).toBe('0.2.8')
    expect(installed.path).toContain(join('0.2.8', 'win32-x64'))
    const reread = await installedBundledObscura(home, 'win32')
    expect(reread?.version).toBe('0.2.8')
    expect(reread?.binary).toBe(join(installed.path, 'obscura.exe'))
  })

  it('rejects unsafe archive entries before extraction', async () => {
    const { home, packageRoot, manifest } = await fixture(['../escape.exe'])
    await expect(installBundledObscura({
      home, packageRoot, manifest,
      listEntries: async () => ['../escape.exe'],
      extract: async () => undefined,
      probe: async () => '0.2.8',
    })).rejects.toThrow(/unsafe paths/)
  })
})
