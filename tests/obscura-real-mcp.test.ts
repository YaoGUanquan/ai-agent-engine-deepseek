import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { installBundledObscura } from '../src/browser-install.ts'
import { obscura, verifyBrowser } from '../skills/ae-e2e-test/scripts/browser.mjs'

const zip = join('assets', 'obscura', 'obscura-x86_64-windows-0.2.8.zip')
const directories: string[] = []
const originalConfig = process.env.AE_BROWSER_CONFIG
afterEach(async () => {
  process.env.AE_BROWSER_CONFIG = originalConfig
  await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true })))
})

describe.skipIf(!existsSync(zip))('real Obscura MCP acceptance', () => {
  it('runs navigate, fill, click, assertion and screenshot through browser.mjs', async () => {
    const home = await mkdtemp(join(tmpdir(), 'ae-obscura-real-mcp-'))
    directories.push(home)
    process.env.AE_BROWSER_CONFIG = join(home, 'missing-browser.json')
    const installed = await installBundledObscura({ home })
    const server = createServer((_request, response) => {
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end(`<!doctype html><meta charset="utf-8"><input name="title"><button type="button" onclick="document.getElementById('out').textContent='Saved'">Save</button><div id="out"></div>`)
    })
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('No HTTP address')
    const outputDir = join(home, 'evidence')
    await import('node:fs/promises').then(({ mkdir }) => mkdir(outputDir, { recursive: true }))
    try {
      const report = await verifyBrowser({
        tool: 'obscura',
        url: `http://127.0.0.1:${address.port}/`,
        syntheticEvidence: true,
        outputDir,
        steps: [
          { action: 'expectText', text: 'Save' },
          { action: 'fill', target: 'input[name=title]', value: 'Fixture' },
          { action: 'click', target: 'button' },
          { action: 'expectText', text: 'Saved' },
          { action: 'screenshot', name: 'saved.png' },
        ],
      }, {
        obscura: (config: Record<string, unknown>) => obscura(
          { ...config, obscuraPath: installed.binary, allowPrivateNetwork: true },
        ),
      }) as any
      expect(report.status).toBe('passed')
      expect(report.tool).toMatchObject({ name: 'obscura', version: '0.2.8' })
      expect(existsSync(join(outputDir, 'saved.png'))).toBe(true)
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()))
    }
  }, 180_000)
})
