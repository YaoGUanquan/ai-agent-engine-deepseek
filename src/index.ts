import type { Context, Volatile } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/cordis-plugin-loader'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import type { PresetDefinition } from '@deepseek-ai/dsh-agent-preset-registry'
import type { Config as PluginConfig } from './types.ts'
import { pluginRpc } from './rpc.ts'
import { CompatibilityService } from './compatibility-service.ts'
import { initialModuleStatuses, mountModule } from './module-runtime.ts'
import { generationOrder, mountFirstPlugin } from './host-plugins.ts'

export const name = 'ai-agent-engine'
export const inject = ['typert']

export interface Config extends Omit<PluginConfig, 'conversationManagement' | 'rolesEnabled'> {
  conversationManagement: Volatile<boolean>
  rolesEnabled: Volatile<boolean>
}

export const Config = z.object({
  engineering: z.boolean().default(true),
  conversationManagement: z.boolean().default(true).volatile(),
  maxMembers: z.natural().min(1).default(8),
  rolesEnabled: z.boolean().default(true).volatile(),
  rolesPath: z.string().default(''),
  updateFeed: z.string().default(''),
})

/** Install an optional native preset without changing the selected default. */
export async function apply(ctx: Context, config: Config): Promise<void> {
  ctx.typert.register({
    package: pluginRpc.package, face: 'host', schemas: [],
    model: { services: [], events: [], objects: [] }, invocations: pluginRpc.descriptors,
  })
  const statuses = initialModuleStatuses()
  // Loader volatile events target only this fiber, not the engineering child.
  ctx.on('loader/volatile-update', paths => {
    if (paths.some(path => path.length === 1 && path[0] === 'rolesEnabled')) {
      ctx.emit('ai-agent-engine/roles-updated')
    }
  })
  await ctx.plugin(CompatibilityService, { statuses })
  mountModule(ctx, 'update', ['typert'], {}, statuses, async scope => {
    const { UpdateService } = await import('./update-service.ts')
    await scope.plugin(UpdateService, {
      pluginName: 'ai-agent-engine-deepseek',
      feed: config.updateFeed,
      repository: 'YaoGUanquan/ai-agent-engine-deepseek',
    })
  })
  mountModule(ctx, 'roles', ['typert'], {}, statuses, async scope => {
    const { RoleCatalogService } = await import('./roles-service.ts')
    await scope.plugin(RoleCatalogService, {
      enabled: () => config.rolesEnabled.get(), rolesPath: config.rolesPath,
    })
  })
  mountModule(ctx, 'browser', ['typert'], {}, statuses, async scope => {
    const { BrowserService } = await import('./browser-service.ts')
    await scope.plugin(BrowserService)
  })
  mountModule(ctx, 'deletion', [
    'agents', 'sessions', 'sessionPersistence', 'sessionQuery', 'storageDomain',
    'workspaceRegistry', 'typert', 'remoteAccess',
  ], {}, statuses, async scope => {
    const { ConversationDeletion } = await import('./conversation-deletion.ts')
    await scope.plugin(ConversationDeletion, {
      enabled: () => config.conversationManagement.get(),
      onUnsupported: () => { statuses.deletion = { state: 'unavailable', reason: 'storage' } },
    })
    if (statuses.deletion.state === 'unavailable') throw new Error('Unsupported deletion storage')
  })
  if (!config.engineering) {
    statuses.engineering = { state: 'unavailable' }
    return
  }
  mountModule(ctx, 'engineering', [
    'loader', 'agentPresets', 'agents', 'sessions', 'sessionPersistence',
    'sessionProjections', 'subagents', 'skills', 'typert', 'systemPrompt', 'tools',
  ], {
    loader: ['entries'], agentPresets: ['readDocument', 'composedPreset', 'register'],
    agents: ['list', 'get'], skills: ['registerProvider'], systemPrompt: ['section'],
    tools: ['register'],
  }, statuses, scope => installEngineering(scope, config, statuses))
}

async function installEngineering(ctx: Context, config: Config, statuses: import('./module-runtime.ts').ModuleStatuses): Promise<false> {
  const [
    engineering,
    { installSkills }, { entryListProblem }, { parseEntryYaml },
  ] = await Promise.all([
    import('./engineering.ts'), import('./skills.ts'),
    import('@deepseek-ai/dsh-agent-preset-registry'),
    import('@deepseek-ai/cordis-plugin-include'),
  ])
  installSkills(ctx)
  // A configured official service may still be starting. Its separately
  // installed module cannot be deduplicated by class identity.
  const configuredTeam = [...ctx.loader.entries()].some(entry =>
    ['@deepseek-ai/dsh-agent-team', '@deepseek-ai/dsh-experimental-agent-team'].includes(entry.options.name) && !entry.disabled)
  if (!ctx.get('agentTeams') && !configuredTeam) {
    await mountFirstPlugin(ctx, generationOrder(
      ctx, '@deepseek-ai/dsh-agent-team', '@deepseek-ai/dsh-experimental-agent-team',
    ).map(specifier => ({
      specifier,
      // 0.3.0's official service rejects the removed maxMembers option.
      config: specifier === '@deepseek-ai/dsh-agent-team' ? {} : { maxMembers: config.maxMembers },
    })))
  }
  const standard = await ctx.agentPresets.readDocument('standard')
  const plugins: unknown = parseEntryYaml(standard.content)
  const problem = entryListProblem(plugins)
  if (problem) throw new Error(`The Standard preset cannot be used as the engineering base: ${problem}`)
  const globalTeamTools = [...ctx.loader.entries()].some(entry =>
    ['@deepseek-ai/dsh-tool-agent-team', '@deepseek-ai/dsh-experimental-tool-agent-team'].includes(entry.options.name) && !entry.disabled)
  // Team operations belong to the official tools, whose API follows the Host.
  // Our policy only needs the service to be ready, not its legacy method names.
  mountModule(ctx, 'engineering', ['agentTeams'], {}, statuses, async ready => {
    await ready.plugin(engineering, {
      teamTools: !globalTeamTools,
      rolesEnabled: () => config.rolesEnabled.get(),
      rolesPath: config.rolesPath,
    })
    await ready.effect(async () => ready.agentPresets.register({
      id: 'ai-agent-engine',
      name: 'AI Agent Engine',
      description: '按需组队的工程协作：需求、前后端实现与分层验证。',
      plugins: [...plugins as PresetDefinition['plugins']],
    }), 'ai-agent-engine.preset()')
  })
  return false
}
