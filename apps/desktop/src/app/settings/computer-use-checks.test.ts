import { describe, expect, it } from 'vitest'

import { type Locale, resolveTranslations, TRANSLATIONS } from '@/i18n'

import { localizedCheckLabel, localizedCheckMessage } from './computer-use-checks'

// What cua-driver 0.52 `doctor --json` reports when LaunchServices knows a second CuaDriver.app.
const DUPLICATE = (count: string) =>
  `${count} of CuaDriver known to macOS; it can open or label permissions with one of them instead of /Applications/CuaDriver.app`

const LOCALES = Object.keys(TRANSLATIONS) as Locale[]
const copyFor = (locale: Locale) => resolveTranslations(locale).settings.toolsets.computerUse

describe('cua-driver doctor checks', () => {
  it('translates the duplicate-copies warning with the count, app and path the driver names', () => {
    const zh = copyFor('zh')

    for (const count of ['1 other copy', '3 other copies']) {
      const text = localizedCheckMessage(DUPLICATE(count), zh)

      expect(text).not.toContain('known to macOS')
      expect(text).toContain(count[0])
      expect(text).toContain('CuaDriver')
      expect(text).toContain('/Applications/CuaDriver.app')
    }

    expect(localizedCheckLabel('duplicate copies', zh)).not.toBe('duplicate copies')
  })

  it('keeps every slot of the warning in each locale that translates it', () => {
    const templates = LOCALES.flatMap(locale => {
      const template = copyFor(locale).checkMessages.duplicateCopies

      return template ? [{ locale, template }] : []
    })

    expect(templates.map(({ locale }) => locale)).toEqual(expect.arrayContaining(['zh', 'zh-hant', 'ja', 'ru', 'ar']))

    for (const { locale, template } of templates) {
      expect({ locale, slots: template.match(/\{\w+\}/g)?.sort() }).toEqual({
        locale,
        slots: ['{app}', '{count}', '{path}']
      })
    }
  })

  it('shows English, and a probe no template covers, as the driver reported it', () => {
    const message = 'not checked: macOS only lets apps with Full Disk Access read the permission database'

    expect(localizedCheckMessage(message, copyFor('zh'))).toBe(message)
    expect(localizedCheckLabel('a probe from a newer driver', copyFor('zh'))).toBe('a probe from a newer driver')
    expect(localizedCheckMessage(DUPLICATE('1 other copy'), copyFor('en'))).toBe(DUPLICATE('1 other copy'))
    expect(localizedCheckLabel('duplicate copies', copyFor('en'))).toBe('duplicate copies')
  })
})
