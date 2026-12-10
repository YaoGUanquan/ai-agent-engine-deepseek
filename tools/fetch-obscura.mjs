import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { mkdir, readFile, rename, rm, stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const manifestPath = join(root, 'assets', 'obscura', 'manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
if (manifest.platform !== 'win32-x64' || manifest.schemaVersion !== 1) throw new Error('Unsupported Obscura manifest')
if (!/^[a-z0-9._-]+\.zip$/i.test(manifest.asset)) throw new Error('Invalid Obscura asset name')
const asset = join(root, 'assets', 'obscura', manifest.asset)

async function digest(path) {
  const hash = createHash('sha256')
  await pipeline(createReadStream(path), hash)
  return hash.digest('hex')
}

if (existsSync(asset) && !process.argv.includes('--force')) {
  const info = await stat(asset)
  if (info.size === manifest.size && await digest(asset) === manifest.sha256) {
    console.log(`Obscura ${manifest.version} is already present and verified.`)
    process.exit(0)
  }
}

const base = `https://github.com/h4ckf0r0day/obscura/releases/download/v${manifest.version}`
const checksumUrl = `${base}/SHA256SUMS`
const assetUrl = `${base}/obscura-x86_64-windows.zip`
const temporary = `${asset}.download-${process.pid}-${Date.now()}`
await mkdir(dirname(asset), { recursive: true })

try {
  const checksumResponse = await fetch(checksumUrl, { redirect: 'follow' })
  if (!checksumResponse.ok) throw new Error(`Could not download SHA256SUMS (${checksumResponse.status})`)
  const checksumText = await checksumResponse.text()
  const line = checksumText.split(/\r?\n/).find(item => item.trim().endsWith('obscura-x86_64-windows.zip'))
  const expected = line?.trim().split(/\s+/)[0]
  if (!expected || !/^[a-f0-9]{64}$/i.test(expected)) throw new Error('SHA256SUMS does not list the Windows archive')
  if (expected.toLowerCase() !== manifest.sha256.toLowerCase()) {
    throw new Error('The upstream Windows archive checksum does not match assets/obscura/manifest.json')
  }

  const response = await fetch(assetUrl, { redirect: 'follow' })
  if (!response.ok || !response.body) throw new Error(`Could not download the Obscura archive (${response.status})`)
  await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary, { flags: 'wx' }))
  const info = await stat(temporary)
  if (info.size !== manifest.size) throw new Error(`Downloaded archive size ${info.size} does not match ${manifest.size}`)
  if ((await digest(temporary)).toLowerCase() !== manifest.sha256.toLowerCase()) {
    throw new Error('Downloaded archive checksum does not match the manifest')
  }
  const entries = spawnSync('tar', ['-tf', temporary], { encoding: 'utf8', timeout: 60_000, windowsHide: true })
  if (entries.status !== 0) throw new Error('Could not list the downloaded archive')
  for (const entry of entries.stdout.split(/\r?\n/).map(item => item.trim()).filter(Boolean)) {
    const normalized = entry.replaceAll('\\', '/')
    if (!normalized || normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)
      || normalized.split('/').some(part => part === '..')) {
      throw new Error(`Unsafe archive entry: ${entry}`)
    }
  }
  await rm(asset, { force: true })
  await rename(temporary, asset)
  console.log(`Fetched Obscura ${manifest.version} (${manifest.size} bytes, sha256 ${manifest.sha256}).`)
} catch (error) {
  await rm(temporary, { force: true }).catch(() => undefined)
  throw error
}
