// @vitest-environment jsdom
import { StrictMode, type ButtonHTMLAttributes, type InputHTMLAttributes } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BrowserSettingsPage } from '../src/browser-settings.tsx'
import { DEFAULT_BROWSER_CONFIG } from '../src/browser-config.ts'
import type { BrowserRemote, BrowserStatusView } from '../src/browser-contract.ts'
import { en, type LocaleKey } from '../src/locales.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  Button: ({ variant: _variant, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }) => <button {...props} />,
  Input: (props: InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
}))
afterEach(cleanup)
const t = (key: LocaleKey) => en[key]

const status: BrowserStatusView = {
  config: { ...DEFAULT_BROWSER_CONFIG, obscuraPath: 'C:\\Tools\\obscura.exe' },
  configExists: true,
  platform: 'win32',
  arch: 'x64',
  bundled: { version: '0.2.8', asset: 'obscura-x86_64-windows-0.2.8.zip', present: true },
  installed: { version: '0.2.7', path: 'C:\\DSH\\obscura' },
  user: { version: '0.2.6', path: 'C:\\Tools\\obscura.exe', source: 'configured' },
  active: { version: '0.2.6', path: 'C:\\Tools\\obscura.exe', source: 'configured' },
  resolution: 'ready',
  updateAvailable: true,
  installing: false,
  mcp: { hostSupports: true, registered: true, configured: false, status: 'connected', name: 'obscura' },
}

function remote(initial = status): BrowserRemote {
  return {
    getStatus: vi.fn(async () => ({ ok: true, value: initial })),
    saveConfig: vi.fn(async (config: typeof initial.config) => ({ ok: true, value: { ...initial, config } })),
    installBundled: vi.fn(async () => ({ ok: true, value: initial })),
    restartMcp: vi.fn(async () => ({ ok: true, value: initial })),
  } as unknown as BrowserRemote
}

function page(rpc: BrowserRemote) {
  return <BrowserSettingsPage {...{ browser: rpc, t } as Parameters<typeof BrowserSettingsPage>[0]} />
}

describe('browser settings page', () => {
  it('shows bundled, installed, user and active versions plus update state', async () => {
    render(<StrictMode>{page(remote())}</StrictMode>)
    expect(await screen.findByText(/0\.2\.8/)).toBeTruthy()
    expect(screen.getByText(/0\.2\.7/).textContent).toContain(en['browser.updateAvailable'])
    expect(screen.getAllByText(/0\.2\.6/).length).toBeGreaterThan(0)
    expect(screen.getByText(en['browser.mcpConnected'])).toBeTruthy()
  })

  it('surfaces a rejected RemoteResult instead of staying in loading', async () => {
    const rpc = {
      ...remote(),
      getStatus: vi.fn(async () => ({ ok: false, error: new Error('host rejected') })),
    } as unknown as BrowserRemote
    render(page(rpc))
    expect(await screen.findByText('host rejected')).toBeTruthy()
  })

  it('saves settings through the remote and never invents a successful install', async () => {
    const rpc = remote()
    render(page(rpc))
    await screen.findByText(en['browser.mcpConnected'])
    const button = screen.getAllByRole('button').find(item => item.textContent === en['browser.save'])
    button?.click()
    expect(rpc.saveConfig).toHaveBeenCalled()
    expect(rpc.installBundled).not.toHaveBeenCalled()
    expect(screen.queryByText(en['browser.installedDone'])).toBeNull()
  })
})
