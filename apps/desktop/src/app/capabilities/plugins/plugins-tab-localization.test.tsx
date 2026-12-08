// The fork's localized plugin copy: curated zh names and descriptions for bundled and catalog
// plugins, and the identifiers a hand-installed plugin keeps. Split from plugins-tab.test.tsx to keep
// that file under the 2,000-line cap; the harness mirrors its setup.
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { $pluginRecords } from '@/contrib/plugins-store'
import { I18nProvider } from '@/i18n'
import { zh } from '@/i18n/zh'
import { queryClient } from '@/lib/query-client'
import { clearAgentPluginRestartRequired } from '@/store/agent-plugin-restart'
import {
  $agentPluginBusy,
  $agentPlugins,
  $agentPluginsError,
  $agentPluginsOwnerKey,
  $agentPluginsProfile,
  $agentPluginsStatus
} from '@/store/agent-plugins'
import { $notifications } from '@/store/notifications'
import { $gatewayState } from '@/store/session'
import { $shellChoice } from '@/store/shell-variant'

import { parseCatalog } from '../catalog/catalog-data'
import { $catalogCardView } from '../catalog/store'

import { PluginsTab } from './plugins-tab'

const requestGateway = vi.fn(async (_method: string, _params?: Record<string, unknown>): Promise<unknown> => ({
  plugins: $agentPlugins.get()
}))

vi.mock('@/app/gateway/hooks/use-gateway-request', () => ({
  useGatewayRequest: () => ({ requestGateway })
}))

beforeEach(() => {
  // Written for the classic Plugins tab (before the redesign shell existed).
  $shellChoice.set(false)
  $gatewayState.set('open')
  $pluginRecords.set({})
  $agentPluginBusy.set(null)
  $agentPlugins.set([])
  $agentPluginsProfile.set(null)
  $agentPluginsOwnerKey.set(undefined)
  $agentPluginsStatus.set('ready')
  $agentPluginsError.set(null)
  clearAgentPluginRestartRequired()
  $notifications.set([])
  $catalogCardView.set(false)
  queryClient.setQueryData(['public-catalog', 'plugins'], parseCatalog('plugins', []))
  requestGateway.mockReset()
  requestGateway.mockImplementation(async () => ({ plugins: $agentPlugins.get() }))
})

afterEach(() => {
  cleanup()
  $shellChoice.set(null)
  queryClient.clear()
})

describe('PluginsTab localized plugin copy', () => {
  it('uses localized names and descriptions for manageable bundled plugins', () => {
    $agentPlugins.set([
      {
        description: 'Raw backend description',
        key: 'disk-cleanup',
        name: 'disk-cleanup',
        source: 'bundled',
        status: 'enabled',
        version: '2.0.0'
      },
      {
        description: 'Raw security description',
        key: 'security-guidance',
        name: 'security-guidance',
        source: 'bundled',
        status: 'enabled',
        version: '0.1.0'
      }
    ])

    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider configClient={null} initialLocale="zh">
          <PluginsTab profile={null} />
        </I18nProvider>
      </QueryClientProvider>
    )

    expect(screen.getAllByText(zh.skills.plugins.bundledNames['disk-cleanup']).length).toBeGreaterThan(0)
    expect(screen.queryByText('disk-cleanup')).toBeNull()
    expect(screen.getAllByText(zh.skills.plugins.bundledDescriptions['disk-cleanup']).length).toBeGreaterThan(0)
    expect(screen.getAllByText(zh.skills.plugins.bundledNames['security-guidance']).length).toBeGreaterThan(0)
    expect(screen.queryByText('security-guidance')).toBeNull()
    expect(screen.getAllByText(zh.skills.plugins.bundledDescriptions['security-guidance']).length).toBeGreaterThan(0)
    expect(screen.queryByText('Raw backend description')).toBeNull()
    expect(screen.queryByText('Raw security description')).toBeNull()
  })

  it('shows the curated zh title and description for a catalog-installed plugin', () => {
    const manifest =
      'Home Assistant for Hermes Agent: a gateway platform adapter plus four smart-home tools. Formerly built into Hermes core.'

    $agentPlugins.set([
      {
        catalog_name: 'homeassistant',
        catalog_tier: 'official',
        description: manifest,
        installed_sha: 'ba30cb0cf86c52bdb5cde88974bc062e97966529',
        key: 'homeassistant',
        name: 'homeassistant',
        source: 'git',
        status: 'enabled',
        version: '2.0.1'
      }
    ])

    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider configClient={null} initialLocale="zh">
          <PluginsTab profile={null} />
        </I18nProvider>
      </QueryClientProvider>
    )

    expect(screen.getAllByText(zh.skills.plugins.bundledNames['homeassistant']).length).toBeGreaterThan(0)
    expect(screen.queryByText('homeassistant')).toBeNull()
    expect(screen.getAllByText(zh.skills.plugins.bundledDescriptions['homeassistant']).length).toBeGreaterThan(0)
    expect(screen.queryByText(manifest)).toBeNull()
  })

  it('keeps a hand-installed plugin name even when a catalog title exists for it', () => {
    $agentPlugins.set([
      {
        description: 'Local checkout',
        key: 'homeassistant',
        name: 'homeassistant',
        source: 'user',
        status: 'enabled',
        version: '0.0.0'
      }
    ])

    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider configClient={null} initialLocale="zh">
          <PluginsTab profile={null} />
        </I18nProvider>
      </QueryClientProvider>
    )

    expect(screen.getAllByText('homeassistant').length).toBeGreaterThan(0)
    expect(screen.queryByText(zh.skills.plugins.bundledNames['homeassistant'])).toBeNull()
  })

  it('keeps a non-bundled plugin name when it matches a bundled plugin id', () => {
    $agentPlugins.set([
      {
        description: 'User-owned replacement',
        key: 'disk-cleanup',
        name: 'disk-cleanup',
        source: 'user',
        status: 'enabled',
        version: '3.0.0'
      }
    ])

    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider configClient={null} initialLocale="zh">
          <PluginsTab profile={null} />
        </I18nProvider>
      </QueryClientProvider>
    )

    expect(screen.getAllByText('disk-cleanup').length).toBeGreaterThan(0)
    expect(screen.queryByText(zh.skills.plugins.bundledNames['disk-cleanup'])).toBeNull()
  })

  // The installed catalog entry carries both the curated localized copy and the
  // pending-update flag: the updates filter narrows to it under its zh title.
  it('narrows the zh updates filter to a pending plugin update without losing its curated title', () => {
    $agentPlugins.set([
      {
        catalog_name: 'homeassistant',
        catalog_sha: 'b'.repeat(40),
        catalog_tier: 'official',
        description: 'Home Assistant manifest',
        installed_sha: 'a'.repeat(40),
        key: 'homeassistant',
        name: 'homeassistant',
        source: 'git',
        status: 'enabled',
        update_available: true,
        version: '2.0.1'
      },
      {
        catalog_name: 'demo-weather',
        description: 'Local weather forecasts',
        installed_sha: 'c'.repeat(40),
        key: 'demo-weather',
        name: 'demo-weather',
        source: 'git',
        status: 'enabled',
        version: '1.0.0'
      }
    ])

    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider configClient={null} initialLocale="zh">
          <PluginsTab profile={null} />
        </I18nProvider>
      </QueryClientProvider>
    )

    expect(screen.getAllByRole('button', { name: 'demo-weather' }).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: zh.catalog.updatesAvailable(1) }))

    expect(screen.queryAllByRole('button', { name: 'demo-weather' })).toEqual([])
    expect(screen.getAllByText(zh.skills.plugins.bundledNames['homeassistant']).length).toBeGreaterThan(0)
    expect(screen.getAllByText(zh.catalog.updateAvailable).length).toBeGreaterThan(0)
    expect(screen.queryByText('homeassistant')).toBeNull()
  })
})
