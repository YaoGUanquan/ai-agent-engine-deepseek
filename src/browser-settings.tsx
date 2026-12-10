import { useCallback, useEffect, useRef, useState } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { Button, Input } from '@deepseek-ai/dsh-client-ui-primitives'
import type { LocaleKey } from './locales.ts'
import type { BrowserConfig, BrowserRemote, BrowserStatusView } from './browser-contract.ts'

type BrowserSettingsProps = PropsRuntime<'settings.section'>
  & PropsLocale<'ai-agent-engine'>
  & { browser?: BrowserRemote }

type Phase = 'loading' | 'ready' | 'saving' | 'installing' | 'error'

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function unwrap<T>(call: Promise<unknown>): Promise<T> {
  const result = await call
  if (result && typeof result === 'object' && 'ok' in result) {
    const wrapped = result as { ok: boolean; value?: T; error?: unknown }
    if (!wrapped.ok) throw wrapped.error
    return wrapped.value as T
  }
  return result as T
}

function sourceKey(source: string): LocaleKey {
  switch (source) {
    case 'configured': return 'browser.sourceConfigured'
    case 'env': return 'browser.sourceEnv'
    case 'path': return 'browser.sourcePath'
    case 'bundled': return 'browser.sourceBundled'
    default: return 'browser.sourceUser'
  }
}

export function BrowserSettingsPage({ browser, t }: BrowserSettingsProps) {
  const [status, setStatus] = useState<BrowserStatusView>()
  const [draft, setDraft] = useState<BrowserConfig>()
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState('')
  const generation = useRef(0)
  const editing = useRef(false)

  const load = useCallback(async (initial = false) => {
    if (!browser) return
    const current = ++generation.current
    try {
      const next = await unwrap<BrowserStatusView>(browser.getStatus({}))
      if (current !== generation.current) return
      setStatus(next)
      setDraft(current => initial || (!editing.current && current === undefined) ? next.config : current)
      setPhase(current => current === 'saving' || current === 'installing' ? current : 'ready')
    } catch (error) {
      if (current !== generation.current) return
      setPhase('error')
      setMessage(messageOf(error))
    }
  }, [browser])

  useEffect(() => {
    void load(true)
    const timer = setInterval(() => { void load() }, 2000)
    return () => {
      generation.current++
      clearInterval(timer)
    }
  }, [load])

  const edit = (patch: Partial<BrowserConfig>) => {
    editing.current = true
    setDraft(current => current ? { ...current, ...patch } : current)
  }

  const save = async () => {
    if (!browser || !draft) return
    const current = ++generation.current
    setPhase('saving')
    setMessage('')
    try {
      const next = await unwrap<BrowserStatusView>(browser.saveConfig(draft))
      if (current !== generation.current) return
      setStatus(next)
      setDraft(next.config)
      editing.current = false
      setPhase('ready')
      setMessage(t('browser.saved'))
    } catch (error) {
      if (current !== generation.current) return
      setPhase('error')
      setMessage(messageOf(error))
    }
  }

  const install = async () => {
    if (!browser) return
    const current = ++generation.current
    setPhase('installing')
    setMessage('')
    try {
      const next = await unwrap<BrowserStatusView>(browser.installBundled({}))
      if (current !== generation.current) return
      setStatus(next)
      setDraft(next.config)
      editing.current = false
      setPhase('ready')
      setMessage(t('browser.installedDone'))
    } catch (error) {
      if (current !== generation.current) return
      setPhase('error')
      setMessage(messageOf(error))
    }
  }

  const restart = async () => {
    if (!browser) return
    const current = ++generation.current
    try {
      const next = await unwrap<BrowserStatusView>(browser.restartMcp({}))
      if (current !== generation.current) return
      setStatus(next)
      setPhase('ready')
    } catch (error) {
      if (current !== generation.current) return
      setPhase('error')
      setMessage(messageOf(error))
    }
  }

  if (!browser) return <p role="alert">{t('browser.mcpHostMissing')}</p>
  if (!status || !draft) {
    return <p role="status">{phase === 'error' ? message : t('browser.loading')}</p>
  }

  const busy = phase === 'saving' || phase === 'installing'
  const version = (value?: { version: string } | undefined) => value?.version ?? t('browser.notDetected')
  const active = status.active
  const mcpText = !status.mcp.hostSupports ? t('browser.mcpHostMissing')
    : !status.config.mcpEnabled ? t('browser.mcpNotEnabled')
      : status.mcp.status === 'connected' ? t('browser.mcpConnected')
        : status.mcp.configured || status.mcp.registered ? status.mcp.status : t('browser.mcpNotRegistered')

  return <div data-ae-browser-settings style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 760 }}>
    <p>{t('browser.intro')}</p>
    <p style={{ opacity: 0.8, fontSize: 12 }}>
      {t('browser.configPath')}: {status.configPath ?? t('browser.pathUnavailable')}
    </p>
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <tbody>
        <tr>
          <th scope="row" style={{ textAlign: 'left', padding: 6 }}>{t('browser.bundled')}</th>
          <td style={{ padding: 6 }}>{version(status.bundled)} {status.bundled?.present === false ? ` · ${t('browser.assetMissing')}` : ''}</td>
        </tr>
        <tr>
          <th scope="row" style={{ textAlign: 'left', padding: 6 }}>{t('browser.installed')}</th>
          <td style={{ padding: 6 }}>
            {version(status.installed)}
            {status.updateAvailable ? ` · ${t('browser.updateAvailable')}` : status.installed ? ` · ${t('browser.upToDate')}` : ''}
          </td>
        </tr>
        <tr>
          <th scope="row" style={{ textAlign: 'left', padding: 6 }}>{t('browser.user')}</th>
          <td style={{ padding: 6 }}>
            {status.user ? `${status.user.version} · ${t(sourceKey(status.user.source))}` : t('browser.notDetected')}
          </td>
        </tr>
        <tr>
          <th scope="row" style={{ textAlign: 'left', padding: 6 }}>{t('browser.active')}</th>
          <td style={{ padding: 6 }}>
            {active ? `${active.version} · ${t(sourceKey(active.source))}` : t('browser.notDetected')}
          </td>
        </tr>
        <tr>
          <th scope="row" style={{ textAlign: 'left', padding: 6 }}>{t('browser.mcpStatus')}</th>
          <td style={{ padding: 6 }}>{mcpText}</td>
        </tr>
      </tbody>
    </table>
    {status.error && <p role="alert">{t('browser.error')}: {status.error}</p>}

    <label style={{ display: 'grid', gap: 4 }}>
      <span>{t('browser.provider')}</span>
      <select disabled={busy} value={draft.provider} onChange={event => edit({ provider: event.target.value as BrowserConfig['provider'] })}>
        <option value="auto">{t('browser.providerAuto')}</option>
        <option value="obscura">{t('browser.providerObscura')}</option>
        <option value="slipwing">{t('browser.providerSlipwing')}</option>
        <option value="playwright">{t('browser.providerPlaywright')}</option>
      </select>
    </label>
    <label style={{ display: 'grid', gap: 4 }}>
      <span>{t('browser.obscuraSource')}</span>
      <select disabled={busy} value={draft.obscuraSource} onChange={event => edit({ obscuraSource: event.target.value as BrowserConfig['obscuraSource'] })}>
        <option value="auto">{t('browser.sourceAuto')}</option>
        <option value="user">{t('browser.obscuraSourceUser')}</option>
        <option value="bundled">{t('browser.obscuraSourceBundled')}</option>
      </select>
    </label>
    <label style={{ display: 'grid', gap: 4 }}>
      <span>{t('browser.obscuraPath')}</span>
      <Input disabled={busy} value={draft.obscuraPath} placeholder="C:\\Tools\\obscura\\obscura.exe"
        onChange={event => edit({ obscuraPath: event.target.value })} />
      <small style={{ opacity: 0.75 }}>{t('browser.obscuraPathHint')}</small>
    </label>
    <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input type="checkbox" disabled={busy} checked={draft.allowPrivateNetwork}
        onChange={event => edit({ allowPrivateNetwork: event.target.checked })} />
      <span>{t('browser.allowPrivateNetwork')}</span>
    </label>
    <small style={{ opacity: 0.75 }}>{t('browser.allowPrivateNetworkHint')}</small>
    <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input type="checkbox" disabled={busy} checked={draft.mcpEnabled}
        onChange={event => edit({ mcpEnabled: event.target.checked })} />
      <span>{t('browser.mcpEnabled')}</span>
    </label>
    <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input type="checkbox" disabled={busy} checked={draft.autoUpdateBundled}
        onChange={event => edit({ autoUpdateBundled: event.target.checked })} />
      <span>{t('browser.autoUpdateBundled')}</span>
    </label>
    <small style={{ opacity: 0.75 }}>{t('browser.updateHint')}</small>

    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Button disabled={busy} onClick={() => { void save() }}>{phase === 'saving' ? t('browser.saving') : t('browser.save')}</Button>
      <Button variant="outline" disabled={busy || !status.bundled || status.bundled.present === false} onClick={() => { void install() }}>
        {phase === 'installing' ? t('browser.installing') : t('browser.install')}
      </Button>
      <Button variant="outline" disabled={busy || !status.mcp.hostSupports} onClick={() => { void restart() }}>{t('browser.restartMcp')}</Button>
      <Button variant="outline" disabled={busy} onClick={() => { void load(true) }}>{t('browser.reload')}</Button>
    </div>
    {message && <p role={phase === 'error' ? 'alert' : 'status'}>{message}</p>}
    {status.installed && <p style={{ opacity: 0.75, fontSize: 12 }}>{t('browser.installedPath')}: {status.installed.path}</p>}
  </div>
}
