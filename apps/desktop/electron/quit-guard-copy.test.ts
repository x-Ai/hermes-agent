import { describe, expect, it } from 'vitest'

import { QUIT_GUARD_COPY, quitGuardCopy, type QuitGuardLocale, resolveQuitGuardLocale } from './quit-guard-copy'

const LOCALES = Object.keys(QUIT_GUARD_COPY) as QuitGuardLocale[]
const TRANSLATED = LOCALES.filter(locale => locale !== 'en')

describe('quit confirmation copy', () => {
  it('serves each renderer locale id from its table and everything else in English', () => {
    expect(resolveQuitGuardLocale('zh')).toBe('zh')
    expect(resolveQuitGuardLocale('zh-CN')).toBe('zh')
    expect(resolveQuitGuardLocale('zh-Hant')).toBe('zh-hant')
    expect(resolveQuitGuardLocale('zh-TW')).toBe('zh-hant')
    expect(resolveQuitGuardLocale('ja-JP')).toBe('ja')
    expect(resolveQuitGuardLocale('ru')).toBe('ru')
    expect(resolveQuitGuardLocale('ar')).toBe('ar')
    expect(resolveQuitGuardLocale('de')).toBe('en')
    expect(resolveQuitGuardLocale(undefined)).toBe('en')
    expect(quitGuardCopy('fr')).toBe(QUIT_GUARD_COPY.en)
  })

  it('names the count, and leaves no English, in every translated table', () => {
    for (const locale of TRANSLATED) {
      const copy = QUIT_GUARD_COPY[locale]
      const prose = [copy.ownedDetail, copy.attachedDetail, ...copy.ownedButtons, ...copy.attachedButtons]

      for (const count of [3, 11, 25]) {
        expect({ locale, count, working: copy.working(count).includes(String(count)) }).toEqual({
          locale,
          count,
          working: true
        })
        expect({ locale, count, more: copy.more(count).includes(String(count)) }).toEqual({ locale, count, more: true })
      }

      expect({ locale, english: prose.filter(text => /\b(?:Quit|Cancel|Keep|agent|chat)\b/i.test(text)) }).toEqual({
        locale,
        english: []
      })
      expect(copy.ownedButtons[0]).not.toBe(copy.ownedButtons[1])
      expect(copy.attachedButtons[0]).not.toBe(copy.attachedButtons[1])
    }
  })

  it('declines the counted noun in Russian and Arabic', () => {
    const ru = QUIT_GUARD_COPY.ru.working
    const ar = QUIT_GUARD_COPY.ar.working

    expect([1, 21, 2, 5, 11].map(ru)).toEqual([
      'Hermes ещё работает над 1 чатом.',
      'Hermes ещё работает над 21 чатом.',
      'Hermes ещё работает над 2 чатами.',
      'Hermes ещё работает над 5 чатами.',
      'Hermes ещё работает над 11 чатами.'
    ])
    expect([1, 2, 3, 11].map(ar)).toEqual([
      'لا يزال Hermes يعمل على محادثة واحدة.',
      'لا يزال Hermes يعمل على محادثتين.',
      'لا يزال Hermes يعمل على 3 محادثات.',
      'لا يزال Hermes يعمل على 11 محادثة.'
    ])
  })
})
