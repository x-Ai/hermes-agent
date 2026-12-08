import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import type * as Hermes from '@/hermes'
import { I18nProvider } from '@/i18n'
import { TRANSLATIONS } from '@/i18n/catalog'
import { setRuntimeI18nLocale } from '@/i18n/runtime'
import type * as Profile from '@/store/profile'

const getMemoryProviderConfig = vi.fn()

vi.mock('@/hermes', async importOriginal => ({
  ...(await importOriginal<typeof Hermes>()),
  getMemoryProviderConfig: (provider: string) => getMemoryProviderConfig(provider),
  saveMemoryProviderConfig: vi.fn()
}))

// The panel's settings-scope seam reads the real profile store (and its @/hermes calls) at import, as
// provider-config-panel.test.tsx mocks them.
vi.mock('@/store/profile', async importOriginal => {
  const { atom } = await import('nanostores')

  return { ...(await importOriginal<typeof Profile>()), $activeGatewayProfile: atom('default') }
})

vi.mock('@/store/notifications', () => ({ notify: vi.fn(), notifyError: vi.fn() }))

const { ProviderConfigPanel } = await import('./provider-config-panel')

// A zh I18nProvider keeps its locale after unmount, so this file holds the panel's Chinese render.
afterEach(() => {
  cleanup()
  setRuntimeI18nLocale('en')
})

// The main process's backend timeout is one English sentence; the panel's inline load error
// printed it verbatim inside its Chinese sentence.
it('names a backend timeout in the UI language when the provider settings fail to load', async () => {
  getMemoryProviderConfig.mockRejectedValueOnce(new Error('Timed out connecting to Hermes backend after 30000ms'))

  render(
    <I18nProvider configClient={null} initialLocale="zh">
      <ProviderConfigPanel provider="honcho" />
    </I18nProvider>
  )

  const zh = TRANSLATIONS.zh

  expect(
    await screen.findByText(zh.settings.memoryProvider.loadFailed(zh.runtimeErrors.backendConnectTimedOut(30)))
  ).toBeTruthy()
  expect(screen.queryByText(/Timed out connecting/)).toBeNull()
})
