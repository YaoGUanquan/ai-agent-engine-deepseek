import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it } from 'vitest'
import { installBundledObscura } from '../src/browser-install.ts'

const zip = join('assets', 'obscura', 'obscura-x86_64-windows-0.2.8.zip')
const directories: string[] = []
afterEach(async () => {
  await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

describe.skipIf(!existsSync(zip))('real bundled Obscura asset', () => {
  it('installs the shipped Windows archive and runs the executable', async () => {
    const home = await mkdtemp(join(tmpdir(), 'ae-obscura-asset-'))
    directories.push(home)
    const installed = await installBundledObscura({ home })
    expect(installed.version).toBe('0.2.8')
    const { stdout } = await promisify(execFile)(installed.binary, ['--version'], { timeout: 15_000, windowsHide: true })
    expect(stdout).toMatch(/0\.2\.8/)
  }, 180_000)
})
