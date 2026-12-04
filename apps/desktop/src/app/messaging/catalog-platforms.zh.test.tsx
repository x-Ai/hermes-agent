import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '@/i18n'
import { zh } from '@/i18n/zh'

import { CatalogPlatformDetail } from './catalog-platforms'

vi.mock('@/hermes', () => ({ installMessagingCatalogPlatform: vi.fn() }))

// The summary and disclosure the catalog API sends for weixin (plugin-catalog/weixin.yaml).
const SUMMARY =
  "Weixin (personal WeChat) messaging platform over Tencent's iLink Bot API: QR login in `hermes gateway setup`, DMs with pairing or allowlists, native images, video, voice and documents through the encrypted CDN, and cron home-channel delivery (deliver=weixin)."

const DISCLOSURE =
  "messages and media travel between Tencent's iLink servers (ilinkai.weixin.qq.com, novac2c.cdn.weixin.qq.com) and your Hermes gateway using the bot token from your own QR login, which is saved in your profile's .env and weixin/accounts/."

const handlers = { onInstallEnd: vi.fn(), onInstallStart: vi.fn(), onInstalled: vi.fn() }

afterEach(cleanup)

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('CatalogPlatformDetail in Simplified Chinese', () => {
  it('shows the translated summary and disclosure instead of the English the catalog sends', () => {
    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <CatalogPlatformDetail
          {...handlers}
          row={{
            badge: 'official',
            blocked: '',
            blocked_reason: '',
            disclosure: DISCLOSURE,
            install_command: 'hermes plugins install weixin',
            name: 'weixin',
            summary: SUMMARY,
            title: 'weixin'
          }}
          scopeProfile={undefined}
        />
      </I18nProvider>
    )

    expect(screen.getByText(zh.messaging.catalog.catalogText[SUMMARY])).toBeTruthy()
    expect(screen.getByText(zh.messaging.catalog.catalogText[DISCLOSURE], { exact: false })).toBeTruthy()
    expect(screen.queryByText(SUMMARY)).toBeNull()
    expect(screen.queryByText(DISCLOSURE, { exact: false })).toBeNull()
  })
})
