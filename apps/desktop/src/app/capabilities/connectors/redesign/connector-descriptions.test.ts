import { describe, expect, it } from 'vitest'

import { CATALOG_DESCRIPTIONS, localizeConnectorDescription } from './connector-descriptions'

const LOCALES = ['zh', 'zh-hant', 'ja', 'ru', 'ar', 'fr', 'de', 'es'] as const

describe('localizeConnectorDescription', () => {
  it('translates a portal catalog line by its English text', () => {
    expect(localizeConnectorDescription('Read, search, draft, and send email', 'zh')).toBe('读取、搜索、起草和发送邮件')
    expect(localizeConnectorDescription('Read and edit spreadsheets', 'zh')).toBe('读取和编辑电子表格')
    expect(localizeConnectorDescription('Read and edit spreadsheets', 'zh-hant')).toBe('讀取及編輯試算表')
    expect(localizeConnectorDescription('Manage zones, DNS, Workers, and storage', 'zh-hant')).toBe(
      '管理區域、DNS、Workers 及儲存空間'
    )
  })

  it('fills the portal fallback line with the app name', () => {
    expect(localizeConnectorDescription('Use Greptile through Hermes', 'zh')).toBe('通过 Hermes 使用 Greptile')
    expect(localizeConnectorDescription('Use Coinbase Wallet through Hermes', 'ja')).toBe(
      'Hermes 経由で Coinbase Wallet を使用'
    )
  })

  it('keeps English and any line it does not know as the portal sent it', () => {
    expect(localizeConnectorDescription('Use Greptile through Hermes', 'en')).toBe('Use Greptile through Hermes')
    expect(localizeConnectorDescription('A brand new connector line', 'zh')).toBe('A brand new connector line')
  })

  it('translates every catalog line in every bundled locale, with no CJK full stop', () => {
    for (const locale of LOCALES) {
      for (const line of CATALOG_DESCRIPTIONS) {
        const localized = localizeConnectorDescription(line, locale)

        expect(localized, `${locale}: ${line}`).not.toBe(line)
        expect(localized, `${locale}: ${line}`).not.toMatch(/[。.]$/)
      }
    }
  })
})
