import { createInterface } from 'node:readline'

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2n1cAAAAASUVORK5CYII='
const send = value => process.stdout.write(JSON.stringify(value) + '\n')
const line = createInterface({ input: process.stdin })

if (process.env.FAKE_MCP_EXIT === '1') process.exit(1)

line.on('line', text => {
  let value
  try {
    value = JSON.parse(text)
  } catch {
    return
  }
  if (value.method === 'initialize') {
    send({
      jsonrpc: '2.0', id: value.id,
      result: {
        protocolVersion: '2025-06-18', capabilities: { tools: {} },
        serverInfo: { name: 'obscura', version: '0.2.8' },
      },
    })
    return
  }
  if (value.method === 'notifications/initialized') return
  if (value.method === 'ping') {
    send({ jsonrpc: '2.0', id: value.id, result: {} })
    return
  }
  if (value.method === 'tools/call') {
    const name = value.params?.name
    if (name === 'browser_screenshot') {
      send({ jsonrpc: '2.0', id: value.id, result: { content: [{ type: 'image', data: PNG, mimeType: 'image/png' }] } })
    } else if (name === 'browser_snapshot') {
      send({ jsonrpc: '2.0', id: value.id, result: { content: [{ type: 'text', text: 'Saved 提交 已保存' }] } })
    } else {
      send({ jsonrpc: '2.0', id: value.id, result: { content: [{ type: 'text', text: 'ok' }] } })
    }
    return
  }
  if (value.id !== undefined) {
    send({ jsonrpc: '2.0', id: value.id, error: { code: -32601, message: `unknown method ${value.method}` } })
  }
})
