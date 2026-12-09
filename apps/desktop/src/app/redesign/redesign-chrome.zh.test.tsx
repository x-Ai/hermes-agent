// @vitest-environment jsdom
import { host } from '@hermes/plugin-sdk'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SimplifiedGlobalNav } from '@/app/chat/sidebar/simplified-global-nav'
import { RootTooltipProvider } from '@/components/ui/tooltip'
import type * as HermesApi from '@/hermes'
import { I18nProvider } from '@/i18n'
import { $gatewayState, setActiveSessionId, setSelectedStoredSessionId, setSessions } from '@/store/session'
import { $shellChoice } from '@/store/shell-variant'
import type { SessionInfo } from '@/types/hermes'

import { OverviewPane } from './overview-pane'

const api = vi.hoisted(() => ({ getCronJobs: vi.fn(async () => []), getSessionMessages: vi.fn() }))

vi.mock('@/hermes', async importOriginal => ({ ...(await importOriginal<typeof HermesApi>()), ...api }))
vi.mock('@/plugins/hermes-bots/i18n', async original =>
  (await import('@/test/bots-screen-mocks')).botsI18nMock(original)
)
vi.mock('@/plugins/hermes-bots/screen-portal', async original =>
  (await import('@/test/bots-screen-mocks')).screenPortalMock(original, { tone: 'unknown' })
)

const zh = (children: React.ReactNode) =>
  render(
    <I18nProvider configClient={null} initialLocale="zh">
      <MemoryRouter>
        <RootTooltipProvider>{children}</RootTooltipProvider>
      </MemoryRouter>
    </I18nProvider>
  )

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  $gatewayState.set('open')
  $shellChoice.set(true)
  vi.spyOn(host, 'profileRoutes').mockResolvedValue([])
  api.getSessionMessages.mockResolvedValue({ messages: [], session_id: 'quiet' })
})

afterEach(() => {
  cleanup()
  setActiveSessionId(null)
  $gatewayState.set('idle')
  $shellChoice.set(null)
  vi.restoreAllMocks()
})

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('the redesign’s chrome in Simplified Chinese', () => {
  it('says the agent is 就绪 under its name in Overview', async () => {
    setSessions([
      {
        id: 'quiet',
        title: 'Small talk',
        profile: 'default',
        last_active: 50,
        message_count: 3,
        started_at: 1
      } as SessionInfo
    ])
    setSelectedStoredSessionId('quiet')

    const { container } = zh(<OverviewPane />)

    await waitFor(() => expect(container.querySelector('.portal-overview-status-word')?.textContent).toBe('就绪'))
    expect(screen.queryByText('Ready')).toBeNull()
  })

  it('names the marketplace 市场 on the rail', () => {
    zh(<SimplifiedGlobalNav onNavigate={vi.fn()} />)

    expect(screen.getByRole('button', { name: '市场' }).querySelector('.codicon-plug')).toBeTruthy()
    expect(screen.queryByText('Hermes Market')).toBeNull()
  })
})
