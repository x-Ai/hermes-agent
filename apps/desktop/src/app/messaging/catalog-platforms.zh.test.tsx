import { cleanup, render, screen } from '@testing-library/react'
import type * as React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Sheet, SheetContent } from '@/components/ui/sheet'
import type { MessagingCatalogPlatform } from '@/hermes'
import { I18nProvider } from '@/i18n'
import { zh } from '@/i18n/zh'

import { CatalogPlatformDetail } from './catalog-platforms'
import { MessagingList } from './portal-list'

vi.mock('@/hermes', () => ({ installMessagingCatalogPlatform: vi.fn() }))

// The summary and disclosure the catalog API sends for weixin (plugin-catalog/weixin.yaml).
const SUMMARY =
  "Weixin (personal WeChat) messaging platform over Tencent's iLink Bot API: QR login in `hermes gateway setup`, DMs with pairing or allowlists, native images, video, voice and documents through the encrypted CDN, and cron home-channel delivery (deliver=weixin)."

const DISCLOSURE =
  "messages and media travel between Tencent's iLink servers (ilinkai.weixin.qq.com, novac2c.cdn.weixin.qq.com) and your Hermes gateway using the bot token from your own QR login, which is saved in your profile's .env and weixin/accounts/."

const ROW: MessagingCatalogPlatform = {
  badge: 'official',
  blocked: '',
  blocked_reason: '',
  disclosure: DISCLOSURE,
  install_command: 'hermes plugins install weixin',
  name: 'weixin',
  summary: SUMMARY,
  title: 'weixin'
}

const handlers = { onInstallEnd: vi.fn(), onInstallStart: vi.fn(), onInstalled: vi.fn() }

// The classic Messaging pane renders the detail inline; the Connections redesign opens it in a sheet.
const SURFACES: [variant: 'classic' | 'sheet', wrap: (detail: React.ReactNode) => React.ReactNode][] = [
  ['classic', detail => detail],
  [
    'sheet',
    detail => (
      <Sheet open>
        <SheetContent>{detail}</SheetContent>
      </Sheet>
    )
  ]
]

afterEach(cleanup)

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('CatalogPlatformDetail in Simplified Chinese', () => {
  it.each(SURFACES)(
    '%s: shows the translated summary and disclosure instead of the English the catalog sends',
    (variant, wrap) => {
      render(
        <I18nProvider configClient={null} initialLocale="zh">
          {wrap(<CatalogPlatformDetail {...handlers} row={ROW} scopeProfile={undefined} variant={variant} />)}
        </I18nProvider>
      )

      expect(screen.getByText(zh.messaging.catalog.catalogText[SUMMARY])).toBeTruthy()
      expect(screen.getByText(zh.messaging.catalog.catalogText[DISCLOSURE], { exact: false })).toBeTruthy()
      expect(screen.queryByText(SUMMARY)).toBeNull()
      expect(screen.queryByText(DISCLOSURE, { exact: false })).toBeNull()
    }
  )
})

// The redesign's Available to install section lists each catalog row as a card under its summary.
describe('MessagingList in Simplified Chinese', () => {
  it('shows the translated summary on an Available to install card', () => {
    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <MessagingList
          catalog={[ROW]}
          filter="all"
          onFilterChange={vi.fn()}
          onOpenCatalog={vi.fn()}
          onOpenPlatform={vi.fn()}
          onQueryChange={vi.fn()}
          pendingByPlatform={{}}
          platforms={[]}
          query=""
        />
      </I18nProvider>
    )

    expect(screen.getByText(zh.messaging.catalog.catalogText[SUMMARY])).toBeTruthy()
    expect(screen.queryByText(SUMMARY)).toBeNull()
  })
})
