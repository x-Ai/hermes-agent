import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { $pluginDecisions, $pluginRecords } from '@/contrib/plugins-store'
import { I18nProvider } from '@/i18n'
import { zh } from '@/i18n/zh'
import { $agentPlugins, $agentPluginsOwnerKey, $agentPluginsProfile, $agentPluginsStatus } from '@/store/agent-plugins'

import { PluginsCollection } from './collection-page'

const { request } = vi.hoisted(() => ({
  request: vi.fn(async (_method: string, _params?: Record<string, unknown>): Promise<unknown> => ({ plugins: [] }))
}))

vi.mock('../settings/settings-owner-request', () => ({
  useSettingsGatewayRequest: () => Object.assign(request, { ownerKey: '["homelab","workbot"]' })
}))
vi.mock('@/contrib/runtime-loader', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  discoverRuntimePlugins: vi.fn(async () => undefined)
}))

const KANBAN_EN = 'Multi-agent task board — board page, sidebar entry, and a live in-flight count in the status bar.'
const KANBAN_ZH = '多智能体任务看板'
const CLEANUP_EN = 'Auto-track and clean up ephemeral files created during Hermes sessions.'

beforeEach(() => {
  $agentPluginsProfile.set('workbot')
  $agentPluginsOwnerKey.set('["homelab","workbot"]')
  $agentPluginsStatus.set('ready')
  $pluginDecisions.set({})
  // A bundled desktop plugin with its manifest's zh copy, and a bundled agent plugin whose manifest ships
  // English only (the curated skills.plugins copy names it).
  $pluginRecords.set({
    kanban: {
      description: KANBAN_EN,
      id: 'kanban',
      kind: 'bundled',
      localizedDescription: { zh: KANBAN_ZH },
      localizedName: { zh: '看板' },
      name: 'Kanban',
      status: 'loaded'
    }
  })
  $agentPlugins.set([
    {
      description: CLEANUP_EN,
      key: 'disk-cleanup',
      name: 'disk-cleanup',
      source: 'bundled',
      status: 'disabled',
      version: '1'
    }
  ])
})

afterEach(() => {
  cleanup()
  $agentPlugins.set([])
  $pluginRecords.set({})
})

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('PluginsCollection in Simplified Chinese', () => {
  it('shows each default plugin under its localized name and description', () => {
    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <MemoryRouter>
          <PluginsCollection owner={{ connectionId: 'homelab', profile: 'workbot' }} />
        </MemoryRouter>
      </I18nProvider>
    )

    expect(screen.getByText('看板')).toBeTruthy()
    expect(screen.getByText(KANBAN_ZH)).toBeTruthy()
    expect(screen.getByText(zh.skills.plugins.bundledNames['disk-cleanup'])).toBeTruthy()
    expect(screen.getByText(zh.skills.plugins.bundledDescriptions['disk-cleanup'])).toBeTruthy()

    for (const english of ['Kanban', KANBAN_EN, 'disk-cleanup', CLEANUP_EN]) {
      expect(screen.queryByText(english), english).toBeNull()
    }
  })
})
