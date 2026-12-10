import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, rmSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join, resolve, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

function npmBin(name, explicit) {
  const directories = (process.env.PATH ?? '').split(process.platform === 'win32' ? ';' : ':')
  const candidates = explicit ? [explicit] : directories.filter(isAbsolute).flatMap(dir => [
    name === 'slipwing' ? join(dir, 'node_modules', name, 'bin', 'workflow.js')
      : join(dir, 'node_modules', '@playwright', 'cli', 'playwright-cli.js'),
    ...(process.platform === 'win32' ? [] : [join(dir, name)]),
  ])
  for (const path of candidates) {
    if (isAbsolute(path) && existsSync(path) && lstatSync(path).isFile()) return realpathSync(path)
    if (isAbsolute(path) && existsSync(path) && lstatSync(path).isSymbolicLink()) return realpathSync(path)
  }
  return null
}

function call(executable, args, cwd) {
  const isJS = /\.(?:m?js|cjs)$/.test(executable)
  const result = spawnSync(isJS ? process.execPath : executable, isJS ? [executable, ...args] : args, {
    cwd, windowsHide: true, timeout: 30_000, encoding: 'utf8', maxBuffer: 2 * 1024 * 1024,
  })
  if (result.status !== 0) throw Error('Browser command failed')
  return result.stdout
}

export function slipwing({ platform = process.platform, arch = process.arch, nodeVersion = process.versions.node, executable, invoke = call } = {}) {
  const [major, minor] = nodeVersion.split('.').map(Number)
  if (platform !== 'win32' || arch !== 'x64' || major < 22 || (major === 22 && minor < 13)) return null
  const path = npmBin('slipwing', executable ?? process.env.AE_SLIPWING_BIN)
  if (!path) return null
  try {
    if (JSON.parse(invoke(path, ['--version'])).data?.version !== '0.5.0') return null
  } catch {
    return null
  }
  const session = 'browser-check-' + randomUUID()
  const cli = (...args) => {
    const result = JSON.parse(invoke(path, ['browser', '--session', session, '--json', ...args]))
    if (!result.success) throw Error('Slipwing operation failed')
    return result.data
  }
  return {
    name: 'slipwing', version: '0.5.0', open: url => cli('open', url),
    snapshot: () => cli('snapshot').snapshot, click: selector => cli('click', selector),
    fill: (selector, value) => cli('fill', selector, value), screenshot: path => cli('screenshot', path), close: () => cli('close'),
  }
}

export function playwrightCli({ executable, invoke = call } = {}) {
  const path = npmBin('playwright-cli', executable ?? process.env.AE_PLAYWRIGHT_CLI_BIN)
  if (!path) return null
  let version
  try {
    version = invoke(path, ['--version']).match(/\b\d+\.\d+\.\d+\b/)?.[0]
    if (!version) return null
  } catch {
    return null
  }
  const session = '-s=browser-check-' + randomUUID()
  let dir
  const cli = (...args) => invoke(path, [session, ...args], dir)
  const fullPath = item => resolve(dir, item)
  return {
    name: 'playwright', version,
    open: url => {
      if (new URL(url).protocol === 'file:') throw Error('Use the project browser runner for file URLs')
      dir = mkdtempSync(join(tmpdir(), 'prototype-browser-'))
      return cli('open', url)
    },
    snapshot: () => {
      const result = cli('snapshot', '--raw')
      const match = result.match(/\[Snapshot\]\(([^)]+)\)/)
      return match && existsSync(fullPath(match[1])) ? readFileSync(fullPath(match[1]), 'utf8') : result
    },
    click: selector => cli('click', selector), fill: (selector, value) => cli('fill', selector, value),
    screenshot: path => cli('screenshot', '--filename=' + path),
    close: () => {
      if (!dir) return
      cli('close')
      rmSync(dir, { recursive: true })
      dir = null
    },
  }
}

function readBrowserOverlay(env = process.env) {
  const path = env.AE_BROWSER_CONFIG
    ?? join(env.DSH_HOME?.trim() || join(homedir(), '.dsh'), 'ai-agent-engine', 'browser.json')
  try {
    const value = JSON.parse(readFileSync(path, 'utf8'))
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

function isExecutable(path) {
  try {
    return lstatSync(path).isFile()
  } catch {
    return false
  }
}

function resolveObscuraBinary(config, env = process.env) {
  const source = config.obscuraSource ?? 'auto'
  const explicit = config.obscuraPath?.trim() || env.AE_OBSCURA_BIN?.trim()
  if (explicit) return isExecutable(explicit) ? realpathSync(explicit) : null
  if (source !== 'bundled') {
    const name = process.platform === 'win32' ? 'obscura.exe' : 'obscura'
    for (const directory of (env.PATH ?? '').split(process.platform === 'win32' ? ';' : ':')) {
      const candidate = join(directory.replace(/^"(.*)"$/, '$1'), name)
      if (isExecutable(candidate)) return realpathSync(candidate)
    }
  }
  if (source !== 'user' && env.DSH_HOME?.trim()) {
    const root = join(env.DSH_HOME.trim(), 'ai-agent-engine', 'browser', 'obscura')
    try {
      const versions = readdirSync(root, { withFileTypes: true })
        .filter(entry => entry.isDirectory() && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(entry.name))
        .map(entry => entry.name)
        .sort((left, right) => right.localeCompare(left, undefined, { numeric: true }))
      for (const version of versions) {
        const candidate = join(root, version, `${process.platform}-${process.arch}`, process.platform === 'win32' ? 'obscura.exe' : 'obscura')
        if (isExecutable(candidate)) return realpathSync(candidate)
      }
    } catch {
      // No bundled copy.
    }
  }
  return null
}

class McpStdioClient {
  constructor(executable, args, options) {
    this.executable = executable
    this.args = args
    this.options = options
    this.child = null
    this.buffer = ''
    this.nextId = 0
    this.pending = new Map()
    this.stderr = ''
    this.closed = false
  }

  start() {
    return new Promise((resolve, reject) => {
      this.child = spawn(this.executable, this.args, {
        cwd: this.options.cwd, env: this.options.env, windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      })
      this.child.stdout.setEncoding('utf8')
      this.child.stderr.setEncoding('utf8')
      this.child.stdout.on('data', chunk => this.feed(chunk))
      this.child.stderr.on('data', chunk => {
        this.stderr = (this.stderr + chunk).slice(-4096)
      })
      this.child.on('error', error => this.fail(error))
      this.child.on('exit', code => {
        this.closed = true
        this.fail(Error(`Obscura MCP exited with ${code ?? 'unknown status'}${this.stderr ? `: ${this.stderr.trim()}` : ''}`))
      })
      this.request('initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'ae-browser-check', version: '1' },
      }, 30_000).catch(() => this.request('initialize', {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'ae-browser-check', version: '1' },
      }, 30_000)).then(async result => {
        this.notify('notifications/initialized', {})
        resolve(result?.serverInfo ?? {})
      }, reject)
    })
  }

  fail(error) {
    for (const item of this.pending.values()) {
      clearTimeout(item.timer)
      item.reject(error)
    }
    this.pending.clear()
  }

  feed(chunk) {
    this.buffer += chunk
    for (;;) {
      if (/^content-length:/i.test(this.buffer)) {
        const headerEnd = this.buffer.indexOf('\r\n\r\n')
        if (headerEnd === -1) return
        const header = this.buffer.slice(0, headerEnd)
        const length = /content-length:\s*(\d+)/i.exec(header)?.[1]
        if (!length) {
          this.buffer = this.buffer.slice(headerEnd + 4)
          continue
        }
        const bodyStart = headerEnd + 4
        if (this.buffer.length < bodyStart + Number(length)) return
        const body = this.buffer.slice(bodyStart, bodyStart + Number(length))
        this.buffer = this.buffer.slice(bodyStart + Number(length))
        this.message(body)
        continue
      }
      const newline = this.buffer.indexOf('\n')
      if (newline === -1) return
      const line = this.buffer.slice(0, newline).trim()
      this.buffer = this.buffer.slice(newline + 1)
      if (line) this.message(line)
    }
  }

  message(text) {
    let value
    try {
      value = JSON.parse(text)
    } catch {
      return
    }
    if (value && typeof value === 'object' && value.id !== undefined && this.pending.has(value.id)) {
      const item = this.pending.get(value.id)
      this.pending.delete(value.id)
      clearTimeout(item.timer)
      if (value.error) item.reject(Error(value.error.message ?? 'MCP request failed'))
      else item.resolve(value.result)
      return
    }
    if (value?.method === 'ping') this.send({ jsonrpc: '2.0', id: value.id, result: {} })
  }

  send(value) {
    if (!this.child || this.closed) throw Error('Obscura MCP is not running')
    this.child.stdin.write(JSON.stringify(value) + '\n')
  }

  notify(method, params) {
    this.send({ jsonrpc: '2.0', method, params })
  }

  request(method, params, timeoutMs = 30_000) {
    const id = ++this.nextId
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(Error(`MCP request timed out: ${method}`))
      }, timeoutMs)
      this.pending.set(id, { resolve, reject, timer })
      try {
        this.send({ jsonrpc: '2.0', id, method, params })
      } catch (error) {
        clearTimeout(timer)
        this.pending.delete(id)
        reject(error)
      }
    })
  }

  async call(name, args) {
    const result = await this.request('tools/call', { name, arguments: args }, 60_000)
    if (result?.isError) {
      const text = (result.content ?? []).filter(item => item?.type === 'text').map(item => item.text).join('\n')
      throw Error(text || `Obscura tool failed: ${name}`)
    }
    return result?.content ?? []
  }

  async stop() {
    if (!this.child) return
    try { this.child.stdin.end() } catch { /* ignore */ }
    await new Promise(resolve => {
      if (this.closed) return resolve()
      const timer = setTimeout(() => {
        try { this.child.kill() } catch { /* ignore */ }
        resolve()
      }, 2000)
      this.child.once('exit', () => {
        clearTimeout(timer)
        resolve()
      })
    })
    this.closed = true
  }
}

function contentText(content) {
  return content.filter(item => item?.type === 'text').map(item => item.text).join('\n')
}

function contentImage(content) {
  return content.find(item => item?.type === 'image' && typeof item.data === 'string')
}

export function obscura(config = {}, internal = {}) {
  const env = {
    ...process.env,
    OBSCURA_SCRIPT_DEADLINE_MS: '60000',
    ...(config.allowPrivateNetwork !== false ? { OBSCURA_ALLOW_PRIVATE_NETWORK: '1' } : {}),
  }
  const binary = resolveObscuraBinary(config, env)
  if (!binary) return null
  let client
  let version = 'unknown'
  return {
    name: 'obscura',
    get version() { return version },
    async open(url) {
      client = new McpStdioClient(internal.command ?? binary, internal.args ?? ['mcp'], { env, cwd: config.cwd })
      const info = await client.start()
      version = typeof info?.version === 'string' ? info.version : 'unknown'
      await client.call('browser_navigate', { url, waitUntil: 'load' })
    },
    async snapshot() {
      return contentText(await client.call('browser_snapshot', { max_chars: 20_000 }))
    },
    async click(selector) {
      await client.call('browser_click', { selector })
    },
    async fill(selector, value) {
      await client.call('browser_fill', { selector, value })
    },
    async screenshot(path) {
      const image = contentImage(await client.call('browser_screenshot', {}))
      if (!image || !/^image\/png\b/.test(image.mimeType ?? 'image/png')) throw Error('Obscura returned no PNG screenshot')
      const bytes = Buffer.from(image.data, 'base64')
      if (bytes.length < 8 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) {
        throw Error('Obscura returned an invalid PNG screenshot')
      }
      writeFileSync(path, bytes)
    },
    async close() {
      if (!client) return
      try { await client.call('browser_close', {}) } catch { /* best effort */ }
      await client.stop()
      client = undefined
    },
  }
}

function urlFor(input, allowRemote) {
  const url = new URL(input)
  if (url.username || url.password || url.search || !['file:', 'http:', 'https:'].includes(url.protocol)) throw Error('Use a local fixture URL without credentials or query parameters')
  if (url.protocol === 'file:') {
    if (url.hostname || !lstatSync(fileURLToPath(url)).isFile()) throw Error('Use a local fixture file')
  } else if (!allowRemote && !['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname)) {
    throw Error('Remote browser target needs explicit authorization and isolation')
  }
  return url.href
}

export async function verifyBrowser(config, providers = { obscura, slipwing, playwright: playwrightCli }) {
  const overlay = readBrowserOverlay()
  const effective = {
    ...overlay,
    ...config,
    obscuraPath: config.obscuraPath ?? overlay.obscuraPath,
    obscuraSource: config.obscuraSource ?? overlay.obscuraSource,
    allowPrivateNetwork: config.allowPrivateNetwork ?? overlay.allowPrivateNetwork,
  }
  const choice = config.tool ?? (typeof overlay.provider === 'string' ? overlay.provider : 'auto')
  if (!['auto', 'obscura', 'slipwing', 'playwright'].includes(choice) || !Array.isArray(effective.steps)
    || !effective.steps.some(step => step.action === 'expectText')) throw Error('Select a browser and supply an observed page assertion')
  if (effective.steps.some(step => !['expectText', 'click', 'fill', 'screenshot'].includes(step.action)
    || (step.action === 'expectText' && (typeof step.text !== 'string' || !step.text))
    || (['click', 'fill'].includes(step.action) && (typeof step.target !== 'string' || !step.target || step.target.startsWith('-')))
    || (step.action === 'fill' && typeof step.value !== 'string')
    || (step.action === 'screenshot' && !/^[a-z0-9-]+\.png$/i.test(step.name ?? '')))) throw Error('Invalid browser check step')
  const url = urlFor(effective.url, effective.authorizedRemote === true)
  const result = { schemaVersion: 1, status: 'blocked', tool: null, steps: [], startup: [], cleanup: null }
  for (const name of choice === 'auto' ? ['obscura', 'slipwing', 'playwright'] : [choice]) {
    const browser = providers[name]?.(effective)
    if (!browser) {
      result.startup.push({ tool: name, status: 'unavailable' })
      continue
    }
    let started = false
    try {
      await browser.open(url)
      started = true
      result.tool = { name: browser.name, version: browser.version }
      for (const [index, step] of effective.steps.entries()) {
        const evidence = { action: step.action, index: index + 1, status: 'failed' }
        result.steps.push(evidence)
        if (step.action === 'expectText') {
          if (!(await browser.snapshot()).includes(step.text)) throw Error('Page assertion failed')
        } else if (step.action === 'click') {
          await browser.click(step.target)
        } else if (step.action === 'fill') {
          await browser.fill(step.target, step.value)
        } else if (step.action === 'screenshot') {
          if (effective.syntheticEvidence !== true || !effective.outputDir) throw Error('Screenshots require a synthetic fixture and output directory')
          await browser.screenshot(join(effective.outputDir, step.name))
          evidence.artifact = basename(step.name)
        }
        evidence.status = 'passed'
      }
      result.status = 'passed'
    } catch {
      if (started) result.status = 'failed'
      else result.startup.push({ tool: name, status: 'launch-failed' })
    } finally {
      try {
        await browser.close()
        result.cleanup = 'passed'
      } catch {
        result.cleanup = 'failed'
        if (result.status === 'passed') result.status = 'blocked'
      }
    }
    if (started || result.cleanup === 'failed') break
  }
  return result
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const argv = process.argv.slice(2)
    const index = argv.indexOf('--artifacts-root')
    let artifactsRoot
    if (index !== -1) {
      artifactsRoot = argv[index + 1]
      if (!artifactsRoot || artifactsRoot.startsWith('--')) throw Error('Missing artifacts root')
      argv.splice(index, 2)
    }
    const [file, output, ...extra] = argv
    if (!file || !output || extra.length) throw Error('Usage: node browser.mjs <scenario.json> <browser-report.json> [--artifacts-root <directory>]')
    const root = realpathSync(artifactsRoot ?? process.cwd())
    const inside = name => {
      const target = resolve(root, name)
      const rel = relative(root, target)
      if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) throw Error('Path escapes artifacts root')
      let parent = target
      while (!existsSync(parent)) parent = dirname(parent)
      const actual = relative(root, realpathSync(parent))
      if (actual === '..' || actual.startsWith('..' + sep) || isAbsolute(actual)) throw Error('Path escapes artifacts root')
      return target
    }
    const outputPath = inside(output)
    const scenarioPath = artifactsRoot ? inside(file) : file
    const config = JSON.parse(readFileSync(scenarioPath, 'utf8'))
    mkdirSync(dirname(outputPath), { recursive: true })
    const outputDir = join(dirname(outputPath), 'browser-' + randomUUID())
    mkdirSync(outputDir)
    const report = await verifyBrowser({ ...config, outputDir })
    writeFileSync(outputPath, JSON.stringify({ ...report, evidenceDir: basename(outputDir) }, null, 2) + '\n', { flag: 'wx' })
    console.log(JSON.stringify({ status: report.status, tool: report.tool }))
    process.exitCode = { passed: 0, failed: 1, blocked: 2 }[report.status]
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
