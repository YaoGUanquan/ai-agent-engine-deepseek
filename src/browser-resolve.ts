/**
 * Resolve the Obscura executable without guessing. Explicit configuration is
 * fail-closed; PATH/managed candidates are probed and only a working version is
 * reported as active.
 */

import { execFile } from 'node:child_process'
import { lstat } from 'node:fs/promises'
import { delimiter, join } from 'node:path'
import { promisify } from 'node:util'
import { compareVersions, parseVersion } from './update-sources.ts'
import type { ObscuraSource } from './browser-config.ts'

const run = promisify(execFile)
export const MINIMUM_OBSCURA_VERSION = '0.2.6'

export type ObscuraCandidateSource = 'configured' | 'env' | 'path' | 'bundled'

export interface ObscuraCandidateCheck {
  path: string
  source: ObscuraCandidateSource
  state: 'ready' | 'missing' | 'invalid' | 'outdated'
  version?: string
}

export interface ObscuraBinary {
  path: string
  version: string
  source: ObscuraCandidateSource
}

export interface ObscuraResolution {
  state: 'ready' | 'missing' | 'configured-invalid' | 'invalid' | 'outdated'
  binary?: ObscuraBinary
  error?: string
  checked: ObscuraCandidateCheck[]
}

export interface ManagedObscura {
  path: string
  version: string
}

export interface ResolveObscuraOptions {
  obscuraSource: ObscuraSource
  obscuraPath?: string
  managed?: ManagedObscura
  platform?: NodeJS.Platform
  env?: NodeJS.ProcessEnv
  pathEnv?: string
  minimumVersion?: string
  probe?: (path: string) => Promise<string | undefined>
}

export function obscuraBinaryName(platform: NodeJS.Platform = process.platform): string {
  return platform === 'win32' ? 'obscura.exe' : 'obscura'
}

/** `$DSH_HOME/ai-agent-engine/browser/obscura/<version>/win32-x64/obscura.exe`. */
export function managedObscuraPath(home: string, version: string, platform: NodeJS.Platform = process.platform): string {
  return join(home, 'ai-agent-engine', 'browser', 'obscura', version, `${platform}-${process.arch}`, obscuraBinaryName(platform))
}

/** Parse the first semantic version in `obscura --version` output. */
export function parseObscuraVersion(output: string): string | undefined {
  const match = /\b(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\b/.exec(output)
  return match?.[1]
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await lstat(path)).isFile()
  } catch {
    return false
  }
}

async function defaultProbe(path: string): Promise<string | undefined> {
  try {
    const { stdout, stderr } = await run(path, ['--version'], {
      encoding: 'utf8', timeout: 5_000, windowsHide: true, maxBuffer: 1024 * 1024,
    })
    return parseObscuraVersion(`${stdout}\n${stderr}`)
  } catch {
    return undefined
  }
}

function pathCandidates(platform: NodeJS.Platform, pathEnv: string): string[] {
  const names = platform === 'win32' ? ['obscura.exe', 'obscura'] : ['obscura']
  return pathEnv.split(platform === 'win32' ? ';' : delimiter)
    .map(entry => entry.trim().replace(/^"(.*)"$/, '$1'))
    .filter(Boolean)
    .flatMap(entry => names.map(name => join(entry, name)))
}

async function probeCandidate(
  path: string,
  source: ObscuraCandidateSource,
  probe: (path: string) => Promise<string | undefined>,
  minimum: string,
): Promise<ObscuraCandidateCheck> {
  if (!(await isFile(path))) return { path, source, state: 'missing' }
  const version = await probe(path)
  if (!version || !parseVersion(version)) return { path, source, state: 'invalid' }
  if (compareVersions(version, minimum) < 0) return { path, source, state: 'outdated', version }
  return { path, source, state: 'ready', version }
}

/** Resolve the executable, preferring the configured source over bundled. */
export async function resolveObscura(options: ResolveObscuraOptions): Promise<ObscuraResolution> {
  const platform = options.platform ?? process.platform
  const env = options.env ?? process.env
  const probe = options.probe ?? defaultProbe
  const minimum = options.minimumVersion ?? MINIMUM_OBSCURA_VERSION
  const checked: ObscuraCandidateCheck[] = []
  const explicit = options.obscuraPath?.trim()

  if (explicit) {
    const result = await probeCandidate(explicit, 'configured', probe, minimum)
    checked.push(result)
    if (result.state === 'ready') return { state: 'ready', binary: { path: result.path, version: result.version!, source: 'configured' }, checked }
    const error = result.state === 'missing'
      ? 'Configured Obscura path does not exist'
      : result.state === 'outdated'
        ? `Configured Obscura is older than ${minimum}`
        : 'Configured Obscura did not report a valid version'
    return { state: 'configured-invalid', error, checked }
  }

  if (options.obscuraSource !== 'bundled') {
    const envPath = env.AE_OBSCURA_BIN?.trim()
    if (envPath) {
      const result = await probeCandidate(envPath, 'env', probe, minimum)
      checked.push(result)
      if (result.state === 'ready') return { state: 'ready', binary: { path: result.path, version: result.version!, source: 'env' }, checked }
    }
    for (const candidate of pathCandidates(platform, options.pathEnv ?? env.PATH ?? '')) {
      const result = await probeCandidate(candidate, 'path', probe, minimum)
      checked.push(result)
      if (result.state === 'ready') return { state: 'ready', binary: { path: result.path, version: result.version!, source: 'path' }, checked }
    }
  }

  if (options.obscuraSource !== 'user' && options.managed) {
    const result = await probeCandidate(options.managed.path, 'bundled', probe, minimum)
    checked.push(result)
    if (result.state === 'ready') return { state: 'ready', binary: { path: result.path, version: result.version!, source: 'bundled' }, checked }
  }

  const outdated = checked.find(item => item.state === 'outdated')
  if (outdated) {
    return { state: 'outdated', error: `Obscura ${outdated.version ?? 'unknown'} is older than ${minimum}`, checked }
  }
  const invalid = checked.find(item => item.state === 'invalid')
  if (invalid) return { state: 'invalid', error: 'Obscura did not report a valid version', checked }
  return { state: 'missing', checked }
}
