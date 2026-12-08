// @vitest-environment jsdom
import { atom } from 'nanostores'
import { afterEach, expect, it, vi } from 'vitest'

import type { DesktopConnectionsRegistry, DesktopRegistryConnection } from '@/global'
import { resolveTranslations, setRuntimeI18nLocale } from '@/i18n'
import { $connection } from '@/store/session'
import { providePortalPresentation } from '@/store/shell-presentation'

import { installBrowserDesktopBridge } from './browser-desktop-bridge'

// A browser-hosted page without the Webapp's saved-connection relays (a gated host) cannot pop a
// chat on another gateway out into a window: the window would boot on this gateway. That reason is
// the page's own copy, so it reads in the UI language like the rest of the page, in either shell's
// wording (classic says gateway, the redesign says machine).

type RelayWindow = Window & {
  __HERMES_AUTH_REQUIRED__?: boolean
  __HERMES_BASE_PATH__?: string
  __HERMES_UI_SURFACE__?: string
  hermesDesktop?: Window['hermesDesktop']
}

const win = window as unknown as RelayWindow

const row = (id: string, kind: DesktopRegistryConnection['kind'], label: string): DesktopRegistryConnection => ({
  authMode: 'token',
  headerNames: [],
  id,
  kind,
  label,
  tokenPreview: '...abcdef',
  tokenSet: true,
  url: `https://${id}.example.ts.net`
})

const registry: DesktopConnectionsRegistry = {
  connections: [
    { id: 'local', kind: 'local', label: 'Hub', tokenPreview: null, tokenSet: false },
    row('mini', 'remote', 'Mini'),
    row('lab', 'ssh', '实验室')
  ],
  lastUsed: 'local',
  launchMode: 'primary',
  primary: 'local',
  secureTokenStorage: true,
  version: 2
}

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })

function installWebapp(surface: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: URL) =>
      json(
        url.pathname === '/hermes/api/gateway-connections'
          ? registry
          : url.pathname.endsWith('/api/profiles')
            ? { profiles: [{ name: 'default' }] }
            : {}
      )
    )
  )
  win.__HERMES_AUTH_REQUIRED__ = true
  win.__HERMES_BASE_PATH__ = '/hermes'
  win.__HERMES_UI_SURFACE__ = surface
  expect(installBrowserDesktopBridge()).toBe(true)

  return win.hermesDesktop!
}

afterEach(() => {
  delete win.__HERMES_AUTH_REQUIRED__
  delete win.__HERMES_BASE_PATH__
  delete win.__HERMES_UI_SURFACE__
  Reflect.deleteProperty(win, 'hermesDesktop')
  document.documentElement.removeAttribute('data-hermes-desktop-host')
  window.localStorage.clear()
  $connection.set(null)
  setRuntimeI18nLocale('en')
  providePortalPresentation(atom(false))
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const LOCALES = ['zh', 'zh-hant', 'ar'] as const
const SHELLS = ['classic', 'redesign'] as const

it.each(LOCALES.flatMap(locale => SHELLS.map(shell => [locale, shell] as const)))(
  'refuses a chat window on another gateway in the UI language (%s, %s)',
  async (locale, shell) => {
    providePortalPresentation(atom(shell === 'redesign'))
    setRuntimeI18nLocale(locale)
    const desktop = installWebapp('dashboard')
    vi.spyOn(window, 'open').mockReturnValue(null)

    const result = await desktop.openSessionWindow('m1', { connectionId: 'mini', profile: 'default' })
    const refusal = resolveTranslations(locale, shell).settings.gateway.webappRelay.chatOpensInTab

    expect(result.ok).toBe(false)
    expect(result.error).toBe(refusal)
    expect(result.error).not.toBe(resolveTranslations('en', shell).settings.gateway.webappRelay.chatOpensInTab)
  }
)
