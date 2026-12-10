import type { InvocationDescriptor, TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol'
import {
  boolean as z_boolean, enum as z_enum, number as z_number,
  strictObject as z_strictObject, string as z_string, type ZodType as z_ZodType,
} from 'zod'

const namespace = 'aeBrowser'

const browserConfig = z_strictObject({
  version: z_number().int(),
  provider: z_enum(['auto', 'obscura', 'slipwing', 'playwright']),
  obscuraSource: z_enum(['auto', 'user', 'bundled']),
  obscuraPath: z_string().max(4096),
  allowPrivateNetwork: z_boolean(),
  mcpEnabled: z_boolean(),
  autoUpdateBundled: z_boolean(),
})

const bundled = z_strictObject({
  version: z_string().min(1),
  asset: z_string().min(1),
  present: z_boolean(),
  sha256: z_string().optional(),
})

const installed = z_strictObject({
  version: z_string().min(1),
  path: z_string().min(1),
})

const detected = z_strictObject({
  path: z_string().min(1),
  version: z_string().min(1),
  source: z_enum(['configured', 'env', 'path', 'bundled']),
})

const mcp = z_strictObject({
  hostSupports: z_boolean(),
  registered: z_boolean(),
  configured: z_boolean(),
  status: z_string(),
  name: z_string(),
})

const status = z_strictObject({
  config: browserConfig,
  configPath: z_string().optional(),
  configExists: z_boolean(),
  platform: z_string(),
  arch: z_string(),
  bundled: bundled.optional(),
  installed: installed.optional(),
  user: detected.optional(),
  active: detected.optional(),
  resolution: z_enum(['ready', 'missing', 'configured-invalid', 'invalid', 'outdated']),
  updateAvailable: z_boolean(),
  installing: z_boolean(),
  mcp,
  error: z_string().optional(),
})

const emptyRequest = z_strictObject({})

function codec(schema: z_ZodType, name: string) {
  return { mode: 'strict' as const, typeSymbol: `ai-agent-engine-deepseek#${name}`, create: () => schema }
}

const result = codec(status, 'browserStatus')

const methods = [
  { method: 'getStatus', request: emptyRequest, name: 'getBrowserStatusRequest' },
  { method: 'saveConfig', request: browserConfig, name: 'saveBrowserConfigRequest' },
  { method: 'installBundled', request: emptyRequest, name: 'installBundledRequest' },
  { method: 'restartMcp', request: emptyRequest, name: 'restartBrowserMcpRequest' },
] as const

export const browserRpc: TypertRemoteContribution = {
  package: 'ai-agent-engine-deepseek',
  descriptors: methods.map((item): InvocationDescriptor => ({
    id: `ai-agent-engine-deepseek#${namespace}/${item.method}`,
    service: 'aeBrowser',
    namespace,
    method: item.method,
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', codec: codec(item.request, item.name) }],
    result: { ...result, typeSymbol: `ai-agent-engine-deepseek#${item.method}Result` },
  })),
}
