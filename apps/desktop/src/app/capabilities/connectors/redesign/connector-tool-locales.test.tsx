// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '@/i18n'

import type { McpServersController } from '../../mcp/use-mcp-servers'
import { EMPTY_POLICY } from '../data/join'
import type { HostedConnectorsView } from '../data/queries'
import { UNCATEGORISED } from '../derive-tools'
import type { ConnectorCardModel } from '../types'

import { ConnectionToolsPage } from './connection-tools-page'
import {
  loadConnectorToolsLocalePack,
  localizeToolArea,
  localizeToolDescription,
  localizeToolName,
  type NonEnglishBundledLocale
} from './connector-tool-locales'

const LOCALES: readonly NonEnglishBundledLocale[] = ['zh', 'zh-hant', 'ja', 'ru', 'ar', 'fr', 'de', 'es']

const { GMAIL_TOOLS } = vi.hoisted(() => ({
  GMAIL_TOOLS: [
    {
      categories: ['gmail', 'messages'],
      deprecated: false,
      description:
        'Permanently deletes multiple Gmail messages by ID, bypassing Trash. A successful request does not confirm individual messages existed or were deleted.',
      facet: 'destructive',
      hints: ['destructiveHint'],
      name: 'Batch delete Gmail messages',
      slug: 'GMAIL_BATCH_DELETE_MESSAGES'
    },
    {
      categories: ['gmail'],
      deprecated: false,
      description:
        'Retrieves a single Gmail draft by its ID. Use this to fetch and inspect draft content before sending via GMAIL_SEND_DRAFT. The format parameter controls the level of detail returned.',
      facet: 'read',
      hints: ['readOnlyHint'],
      name: 'Get Draft',
      slug: 'GMAIL_GET_DRAFT'
    }
  ]
}))

vi.mock('../data/queries', () => ({
  useConnectorTools: () => ({
    refresh: () => undefined,
    retry: () => undefined,
    signedOut: false,
    status: null,
    tools: GMAIL_TOOLS
  })
}))

const CONTROLLER = {
  authenticate: vi.fn(async () => undefined),
  probes: {},
  runProbe: vi.fn(async () => undefined),
  servers: {},
  setServerEnabled: vi.fn(async () => undefined),
  setServerTools: vi.fn(async () => true)
} as unknown as McpServersController

const GMAIL_CARD: ConnectorCardModel = {
  inCatalog: true,
  name: 'Gmail',
  residency: 'hosted',
  slug: 'gmail',
  state: 'connected',
  stateWord: 'connected',
  ways: {
    hosted: {
      accounts: [],
      connected: true,
      retiredAccounts: [],
      state: 'connected'
    },
    local: null
  }
}

const HOSTED_VIEW: HostedConnectorsView = {
  accounts: [],
  accountsLoaded: true,
  accountsStatus: 'ready',
  listSlugs: new Set(['gmail']),
  phase: 'ready',
  policy: {
    ...EMPTY_POLICY,
    member: {
      allowed: null,
      denied: new Set(),
      revision: 'rev-1',
      tags: { disable: [], enable: [] },
      tools: {}
    }
  },
  refetch: vi.fn(),
  retryRules: vi.fn(),
  rows: [],
  rulesFailed: false,
  rulesSignedOut: false,
  titles: { gmail: 'Gmail' }
}

afterEach(cleanup)

describe('connector tool locale packs', () => {
  it('returns null for English and loads a complete pack for every non-English bundled locale', async () => {
    expect(await loadConnectorToolsLocalePack('en')).toBeNull()

    const packs = await Promise.all(LOCALES.map(async locale => [locale, await loadConnectorToolsLocalePack(locale)] as const))
    const firstPack = packs[0]?.[1]

    expect(firstPack).not.toBeNull()
    const expectedAreas = Object.keys(firstPack!.areas).sort()
    const expectedTools = Object.keys(firstPack!.tools).sort()

    expect(expectedAreas.length).toBeGreaterThan(500)
    expect(expectedTools.length).toBeGreaterThan(5000)

    for (const [locale, pack] of packs) {
      expect(pack, locale).not.toBeNull()
      expect(Object.keys(pack!.areas).sort(), `${locale} areas`).toEqual(expectedAreas)
      expect(Object.keys(pack!.tools).sort(), `${locale} tools`).toEqual(expectedTools)

      for (const area of expectedAreas) {
        expect(pack!.areas[area]?.trim().length, `${locale} area ${area}`).toBeGreaterThan(0)
      }

      for (const slug of ['GMAIL_BATCH_DELETE_MESSAGES', 'GMAIL_BATCH_MODIFY_MESSAGES', 'GMAIL_DELETE_THREAD', 'GMAIL_GET_DRAFT']) {
        const entry = pack!.tools[slug]

        expect(entry, `${locale} ${slug}`).toBeDefined()
        expect(entry?.[0].trim().length, `${locale} ${slug} name`).toBeGreaterThan(0)
        expect(entry?.[1].trim().length, `${locale} ${slug} description`).toBeGreaterThan(0)
      }
    }
  })

  it('localizes areas, names, and descriptions with graceful fallbacks', async () => {
    const zhPack = await loadConnectorToolsLocalePack('zh')

    expect(zhPack).not.toBeNull()
    expect(localizeToolArea(UNCATEGORISED, zhPack, '未分类')).toBe('未分类')
    expect(localizeToolArea('messages', zhPack, '未分类')).toBe(zhPack!.areas.messages)
    expect(localizeToolArea('Messages', zhPack, '未分类')).toBe(zhPack!.areas.messages)
    expect(localizeToolArea('unknown_custom_area', zhPack, '未分类')).toBe('unknown custom area')

    expect(
      localizeToolName({ name: 'Batch delete Gmail messages', slug: 'GMAIL_BATCH_DELETE_MESSAGES' }, zhPack)
    ).toBe(zhPack!.tools.GMAIL_BATCH_DELETE_MESSAGES?.[0])
    expect(localizeToolName({ name: 'custom_local_tool', slug: 'custom_local_tool' }, zhPack)).toBe(
      'Custom local tool'
    )

    expect(
      localizeToolDescription(
        { description: 'Fallback desc', slug: 'GMAIL_BATCH_DELETE_MESSAGES' },
        zhPack
      )
    ).toBe(zhPack!.tools.GMAIL_BATCH_DELETE_MESSAGES?.[1])
    expect(localizeToolDescription({ description: 'Fallback desc', slug: 'custom_local_tool' }, zhPack)).toBe(
      'Fallback desc'
    )
  })
})

describe('ConnectionToolsPage localization', () => {
  it('renders localized areas, tool names, and descriptions while keeping raw tool slugs in zh', async () => {
    const zhPack = await loadConnectorToolsLocalePack('zh')

    expect(zhPack).not.toBeNull()
    const [batchDeleteName, batchDeleteDesc] = zhPack!.tools.GMAIL_BATCH_DELETE_MESSAGES!
    const [getDraftName] = zhPack!.tools.GMAIL_GET_DRAFT!

    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <ConnectionToolsPage
          agentControls
          card={GMAIL_CARD}
          controller={CONTROLLER}
          hosted={HOSTED_VIEW}
          onBack={vi.fn()}
          onDisconnect={vi.fn()}
          onOpenApp={vi.fn()}
          onReconnect={vi.fn()}
          profile="default"
        />
      </I18nProvider>
    )

    await waitFor(() => {
      expect(screen.getAllByText(batchDeleteName).length).toBeGreaterThan(0)
    })

    expect(screen.getByRole('heading', { level: 2, name: `${zhPack!.areas.gmail} (2)` })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: `${zhPack!.areas.messages} (1)` })).toBeTruthy()

    const [expandButton] = screen.getAllByRole('button', { name: batchDeleteName })
    fireEvent.click(expandButton!)

    expect(screen.getAllByText(batchDeleteDesc).length).toBeGreaterThan(0)
    expect(screen.getAllByText('工具名称： GMAIL_BATCH_DELETE_MESSAGES').length).toBeGreaterThan(0)

    const searchInput = screen.getByRole('textbox', { name: '搜索 Gmail 工具' })
    fireEvent.change(searchInput, { target: { value: getDraftName } })
    expect(screen.getByText(getDraftName)).toBeTruthy()
    expect(screen.queryByText(batchDeleteName)).toBeNull()

    fireEvent.change(searchInput, { target: { value: 'GMAIL_BATCH_DELETE_MESSAGES' } })
    expect(screen.getAllByText(batchDeleteName).length).toBeGreaterThan(0)
  })
})
