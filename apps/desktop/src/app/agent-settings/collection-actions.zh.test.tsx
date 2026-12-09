import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '@/i18n'
import { zh } from '@/i18n/zh'

import { ActionsCollection } from './collection-page'

const WEB_TOOLS = 'web_search, web_extract'
const MOBILE_EN =
  'Push notifications (APNs and FCM through a push relay, with encrypted previews and Live Activity snapshots) and paired mobile device capabilities (Calendar, Reminders, Health, Contacts, location, alarms and timers) for the Hermes Agent mobile apps.'

// What /api/tools sends: a core toolset (emoji label, tool-name blurb) and a plugin toolset (its
// label made from the key, its manifest's description).
vi.mock('../capabilities/toolsets/toolsets-data', () => ({
  toolsetsQueryKey: () => ['toolsets'],
  useToolsetsQuery: () => ({
    data: [
      {
        configured: true,
        description: WEB_TOOLS,
        enabled: true,
        label: '🔍 Web Search & Scraping',
        name: 'web',
        tools: []
      },
      {
        configured: false,
        description: MOBILE_EN,
        enabled: true,
        label: '🔌 Mobile Device',
        name: 'mobile_device',
        tools: []
      }
    ],
    isError: false,
    isPending: false,
    refetch: vi.fn()
  })
}))
vi.mock('./settings-editor', () => ({ AgentToolKeys: () => null }))
vi.mock('../settings/config-settings', () => ({ ConfigSettings: () => null }))
vi.mock('../capabilities/toolsets/toolset-detail', () => ({ ToolsetDetail: () => null }))

afterEach(cleanup)

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('ActionsCollection in Simplified Chinese', () => {
  it('names and describes each toolset from the zh catalog', () => {
    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <MemoryRouter>
            <ActionsCollection owner={{ connectionId: 'local', profile: 'default' }} />
          </MemoryRouter>
        </QueryClientProvider>
      </I18nProvider>
    )

    expect(screen.getByText(zh.skills.toolsetLabels.web)).toBeTruthy()
    expect(screen.getByText(zh.skills.toolsetDescriptions.web)).toBeTruthy()
    // A row still waiting on setup says so where its description would go.
    expect(screen.getByText(zh.skills.toolsetLabels.mobile_device)).toBeTruthy()

    for (const english of ['Web Search & Scraping', WEB_TOOLS, 'Mobile Device', MOBILE_EN]) {
      expect(screen.queryByText(english), english).toBeNull()
    }

    // An unconfigured toolset's Set up opens a sheet titled with the same name.
    fireEvent.click(screen.getByRole('button', { name: '设置' }))
    expect(within(screen.getByRole('dialog')).getByText(zh.skills.toolsetLabels.mobile_device)).toBeTruthy()
  })
})
