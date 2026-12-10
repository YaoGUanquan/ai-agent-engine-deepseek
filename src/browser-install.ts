/**
 * Install the bundled Obscura archive into the user's DSH home. The archive is
 * shipped in the plugin tarball, never extracted inside the package directory.
 */

import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { compareVersions, parseVersion } from './update-sources.ts'

const run = promisify(execFile)

export interface BundledObscuraManifest {
  schemaVersion: 1
  platform: 'win32-x64'
  version: string
  asset: string
  sha256: string
  size: number
  source: string
  license: string
}

export interface InstalledObscura {
  version: string
  path: string
  binary: string
  manifest: BundledObscuraManifest
}

export interface InstallBundledOptions {
  home: string
  packageRoot?: string
  platform?: NodeJS.Platform
  arch?: string
  manifest?: BundledObscuraManifest
  probe?: (path: string) => Promise<string | undefined>
  extract?: (zip: string, target: string) => Promise<void>
  listEntries?: (zip: string) => Promise<string[]>
}

export const DEFAULT_OBSCURA_PACKAGE_ROOT = fileURLToPath(new URL('../', import.meta.url))
const PLATFORM = 'win32-x64'

function manifestPath(root: string): string {
  return join(root, 'assets', 'obscura', 'manifest.json')
}

function binaryName(platform: NodeJS.Platform): string {
  return platform === 'win32' ? 'obscura.exe' : 'obscura'
}

function isSafeEntry(name: string): boolean {
  const normalized = name.replaceAll('\\', '/')
  if (!normalized || normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) return false
  return !normalized.split('/').some(part => part === '..')
}

function record(value: unknown): Record<string, unknown> | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined
  return value as Record<string, unknown>
}

export async function readBundledManifest(packageRoot = DEFAULT_OBSCURA_PACKAGE_ROOT): Promise<BundledObscuraManifest | undefined> {
  let raw: unknown
  try {
    raw = JSON.parse(await readFile(manifestPath(packageRoot), 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
  const value = record(raw)
  if (!value || value.schemaVersion !== 1 || value.platform !== PLATFORM) throw new Error('Invalid bundled Obscura manifest')
  for (const key of ['version', 'asset', 'sha256', 'source', 'license'] as const) {
    if (typeof value[key] !== 'string' || !value[key]) throw new Error(`Invalid bundled Obscura manifest: ${key}`)
  }
  if (parseVersion(value.version as string) === undefined) throw new Error('Invalid bundled Obscura version')
  if (typeof value.size !== 'number' || !Number.isSafeInteger(value.size) || value.size <= 0) {
    throw new Error('Invalid bundled Obscura size')
  }
  if (!/^[a-f0-9]{64}$/i.test(value.sha256 as string)) throw new Error('Invalid bundled Obscura checksum')
  if (!/^[a-z0-9._-]+\.zip$/i.test(value.asset as string)) throw new Error('Invalid bundled Obscura asset name')
  return value as unknown as BundledObscuraManifest
}

export async function sha256File(path: string): Promise<string> {
  const hash = createHash('sha256')
  await new Promise<void>((resolvePromise, reject) => {
    const stream = createReadStream(path)
    stream.on('data', chunk => hash.update(chunk))
    stream.on('error', reject)
    stream.on('end', () => resolvePromise())
  })
  return hash.digest('hex')
}

export async function verifyBundledAsset(
  manifest: BundledObscuraManifest,
  packageRoot = DEFAULT_OBSCURA_PACKAGE_ROOT,
): Promise<string> {
  const zip = join(packageRoot, 'assets', 'obscura', manifest.asset)
  const info = await stat(zip).catch(() => undefined)
  if (!info || !info.isFile()) throw new Error('Bundled Obscura archive is missing')
  if (info.size !== manifest.size) throw new Error('Bundled Obscura archive size does not match the manifest')
  const digest = await sha256File(zip)
  if (digest.toLowerCase() !== manifest.sha256.toLowerCase()) throw new Error('Bundled Obscura archive checksum does not match')
  return zip
}

export async function listZipEntries(zip: string): Promise<string[]> {
  const { stdout } = await run('tar', ['-tf', zip], { encoding: 'utf8', timeout: 30_000, windowsHide: true, maxBuffer: 8 * 1024 * 1024 })
  return stdout.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}

export async function extractZip(zip: string, target: string): Promise<void> {
  try {
    await run('tar', ['-xf', zip, '-C', target], { timeout: 120_000, windowsHide: true })
  } catch {
    if (process.platform !== 'win32') throw new Error('Could not extract the Obscura archive')
    await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      `Expand-Archive -LiteralPath '${zip.replaceAll("'", "''")}' -DestinationPath '${target.replaceAll("'", "''")}' -Force`,
    ], { timeout: 120_000, windowsHide: true })
  }
}

async function defaultProbe(path: string): Promise<string | undefined> {
  try {
    const { stdout, stderr } = await run(path, ['--version'], { encoding: 'utf8', timeout: 5_000, windowsHide: true })
    return /\b(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\b/.exec(`${stdout}\n${stderr}`)?.[1]
  } catch {
    return undefined
  }
}

/** Highest installed bundled copy, if its binary still exists. */
export async function installedBundledObscura(home: string, platform: NodeJS.Platform = process.platform): Promise<InstalledObscura | undefined> {
  const root = join(home, 'ai-agent-engine', 'browser', 'obscura')
  let versions: string[]
  try {
    versions = (await readdir(root, { withFileTypes: true }))
      .filter(entry => entry.isDirectory() && parseVersion(entry.name))
      .map(entry => entry.name)
  } catch {
    return undefined
  }
  for (const version of versions.sort((a, b) => compareVersions(b, a))) {
    const path = join(root, version, PLATFORM)
    try {
      const manifest = JSON.parse(await readFile(join(path, 'manifest.json'), 'utf8')) as BundledObscuraManifest
      const binary = join(path, binaryName(platform))
      const info = await lstat(binary)
      if (!info.isFile() || manifest.version !== version) continue
      return { version, path, binary, manifest }
    } catch {
      // Try the next installed version.
    }
  }
  return undefined
}

export function installedManifestPath(home: string, version: string): string {
  return join(home, 'ai-agent-engine', 'browser', 'obscura', version, PLATFORM, 'manifest.json')
}

/** Extract/verify the bundled archive and atomically publish it. */
export async function installBundledObscura(options: InstallBundledOptions): Promise<InstalledObscura> {
  const platform = options.platform ?? process.platform
  const arch = options.arch ?? process.arch
  if (platform !== 'win32' || arch !== 'x64') throw new Error('The bundled Obscura archive supports Windows x64 only')
  const packageRoot = options.packageRoot ?? DEFAULT_OBSCURA_PACKAGE_ROOT
  const manifest = options.manifest ?? await readBundledManifest(packageRoot)
  if (!manifest) throw new Error('Bundled Obscura manifest is missing')
  const zip = await verifyBundledAsset(manifest, packageRoot)
  const entries = await (options.listEntries ?? listZipEntries)(zip)
  if (!entries.length || entries.some(entry => !isSafeEntry(entry))) throw new Error('Bundled Obscura archive contains unsafe paths')

  const target = join(options.home, 'ai-agent-engine', 'browser', 'obscura', manifest.version, PLATFORM)
  const existing = await readFile(join(target, 'manifest.json'), 'utf8').then(JSON.parse, () => undefined) as BundledObscuraManifest | undefined
  const probe = options.probe ?? defaultProbe
  if (existing?.version === manifest.version && existing.sha256 === manifest.sha256) {
    const version = await probe(join(target, binaryName(platform)))
    if (version === manifest.version) {
      return { version: manifest.version, path: target, binary: join(target, binaryName(platform)), manifest: existing }
    }
  }

  const parent = dirname(target)
  await mkdir(parent, { recursive: true, mode: 0o700 })
  const temporary = `${target}.tmp-${process.pid}-${Date.now()}`
  await rm(temporary, { recursive: true, force: true })
  await mkdir(temporary, { recursive: true })
  try {
    await (options.extract ?? extractZip)(zip, temporary)
    const binary = join(temporary, binaryName(platform))
    const version = await probe(binary)
    if (version !== manifest.version) throw new Error(`Bundled Obscura reported ${version ?? 'no version'}; expected ${manifest.version}`)
    await writeFile(join(temporary, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' })
    const backup = `${target}.old-${Date.now()}`
    let hadTarget = false
    try {
      await lstat(target)
      hadTarget = true
      await rename(target, backup)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    try {
      await rename(temporary, target)
    } catch (error) {
      if (hadTarget) await rename(backup, target).catch(() => undefined)
      throw error
    }
    return { version: manifest.version, path: target, binary: join(target, binaryName(platform)), manifest }
  } catch (error) {
    await rm(temporary, { recursive: true, force: true }).catch(() => undefined)
    throw error
  }
}
