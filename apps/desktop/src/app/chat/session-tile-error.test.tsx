import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'

import { resolveTranslations } from '@/i18n'
import { I18nProvider } from '@/i18n/context'
import { $gatewayState } from '@/store/session'
import {
  $sessionTiles,
  type SessionTileDelegate,
  sessionTileDelegate,
  setSessionTileDelegate
} from '@/store/session-states'
import { $shellChoice } from '@/store/shell-variant'

import { SessionTilePane } from './session-tile'

it('starts a secondary tile before its first socket or roster report', () => {
  const previous = sessionTileDelegate()
  const gateway = $gatewayState.get()
  const resumeTile = vi.fn(() => new Promise<string>(() => {}))

  try {
    $gatewayState.set('open')
    setSessionTileDelegate({ resumeTile } as unknown as SessionTileDelegate)
    $sessionTiles.set([{ ownerRoute: { connectionId: 'remote', profile: 'writer' }, storedSessionId: 'cold' }])
    render(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <SessionTilePane storedSessionId="cold" />
        </QueryClientProvider>
      </MemoryRouter>
    )
    expect(resumeTile).toHaveBeenCalledWith('cold')
  } finally {
    cleanup()
    setSessionTileDelegate(previous as SessionTileDelegate)
    $gatewayState.set(gateway)
  }
})
afterEach(() => {
  cleanup()
  $sessionTiles.set([])
  $shellChoice.set(null)
})

it('reads a failed tile in the app language in both shells', () => {
  $shellChoice.set(false)
  $sessionTiles.set([{ storedSessionId: 'broken', error: 'boom' }])
  render(
    <I18nProvider configClient={null} initialLocale="de">
      <SessionTilePane storedSessionId="broken" />
    </I18nProvider>
  )

  const classic = resolveTranslations('de')
  expect(screen.getByText(classic.assistant.thread.openSessionFailed)).toBeTruthy()
  expect(screen.getByRole('button', { name: classic.common.retry })).toBeTruthy()

  act(() => $shellChoice.set(true))
  const de = resolveTranslations('de', 'redesign')
  expect(screen.getByText(de.desktop.sessionOpenFailed)).toBeTruthy()
  expect(screen.getByRole('button', { name: de.common.retry })).toBeTruthy()
  expect(de.common.retry).not.toBe('Retry')
})
