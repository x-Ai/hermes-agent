// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'

import { TRANSLATIONS } from './catalog'
import {
  DEFAULT_LOCALE,
  detectSystemLocale,
  isLocale,
  isSupportedLocaleValue,
  LOCALE_OPTIONS,
  LOCALE_STORAGE_KEY,
  normalizeLocale,
  resolvePreferredLocale,
  writeStoredLocale
} from './languages'

describe('desktop i18n languages', () => {
  afterEach(() => window.localStorage.removeItem(LOCALE_STORAGE_KEY))

  it('normalizes supported locale aliases', () => {
    expect(normalizeLocale('en')).toBe('en')
    expect(normalizeLocale('EN-US')).toBe('en')
    expect(normalizeLocale('zh-CN')).toBe('zh')
    expect(normalizeLocale('zh-Hans')).toBe('zh')
    expect(normalizeLocale(' zh_hans_cn ')).toBe('zh')
    expect(normalizeLocale('zh-Hant')).toBe('zh-hant')
    expect(normalizeLocale('zh-TW')).toBe('zh-hant')
    expect(normalizeLocale('zh_HK')).toBe('zh-hant')
    expect(normalizeLocale('AR-SA')).toBe('ar')
    expect(normalizeLocale('Русский')).toBe('ru')
    expect(normalizeLocale('ES-419')).toBe('es')
  })

  it('falls back to English for empty or unsupported values', () => {
    expect(normalizeLocale(null)).toBe(DEFAULT_LOCALE)
    expect(normalizeLocale('')).toBe(DEFAULT_LOCALE)
    expect(normalizeLocale('it')).toBe(DEFAULT_LOCALE)
  })

  it('distinguishes exact locale ids from supported config aliases', () => {
    expect(isSupportedLocaleValue('zh-CN')).toBe(true)
    expect(isSupportedLocaleValue('zh-TW')).toBe(true)
    expect(isSupportedLocaleValue('it')).toBe(false)
    expect(isLocale('zh-CN')).toBe(false)
    expect(isLocale('zh')).toBe(true)
  })

  it('round-trips every picker option through its display.language value to a registered catalog', () => {
    for (const option of LOCALE_OPTIONS) {
      expect(normalizeLocale(option.configValue)).toBe(option.id)
      expect(TRANSLATIONS[option.id]).toBeDefined()
    }

    expect(Object.keys(TRANSLATIONS).sort()).toEqual(LOCALE_OPTIONS.map(option => option.id).sort())
  })

  it('uses the cached UI locale before the backend is available', () => {
    writeStoredLocale('zh')

    expect(resolvePreferredLocale(undefined, ['en-US'])).toBe('zh')
    expect(resolvePreferredLocale('ja', ['en-US'])).toBe('ja')
  })

  it('uses the first supported OS locale when no cached choice exists', () => {
    expect(detectSystemLocale(['it-IT', 'zh-CN', 'en-US'])).toBe('zh')
    expect(detectSystemLocale(['fr-CA'])).toBe('fr')
    expect(detectSystemLocale(['unknown'])).toBe(DEFAULT_LOCALE)
  })
})
