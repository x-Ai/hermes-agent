import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

import { type Locale, resolveTranslations, TRANSLATIONS } from '@/i18n'

import { localizeCatalogPlatformText } from './catalog-platform-localization'

const LOCALES = Object.keys(TRANSLATIONS) as Locale[]
const CATALOG_DIR = join(process.cwd(), '..', '..', 'plugin-catalog')

// The sentences hermes_cli/plugin_catalog_presence.py cuts from a description: the summary is
// `first_sentence(description)`, the disclosure `first_sentence` of what follows `Disclosure:`.
const squash = (text: string) => text.split(/\s+/).filter(Boolean).join(' ')

function firstSentence(text: string) {
  const flat = squash(text)
  const end = flat.indexOf('. ')

  return end < 0 ? flat : flat.slice(0, end + 1)
}

function disclosure(text: string) {
  const match = squash(text).match(/\bDisclosure\s*[:—]\s*(.+)/)

  return match ? firstSentence(match[1]) : ''
}

interface CatalogEntry {
  category?: string
  description?: string
  name: string
  tier?: string
}

// Every row the messaging catalog can offer (hermes_cli/catalog_platform_listing.py): platform
// entries of the official and verified tiers, read from the catalog this checkout ships.
const OFFERED = readdirSync(CATALOG_DIR)
  .filter(file => file.endsWith('.yaml'))
  .map(file => readFileSync(join(CATALOG_DIR, file), 'utf8'))
  .filter(text => /^category:\s*platform\s*$/m.test(text))
  .map(text => parse(text) as CatalogEntry)
  .filter(entry => entry.category === 'platform' && (entry.tier === 'official' || entry.tier === 'verified'))

const SENTENCES = OFFERED.flatMap(({ description = '', name }) =>
  [
    { field: 'summary', name, text: firstSentence(description) },
    { field: 'disclosure', name, text: disclosure(description) }
  ].filter(({ text }) => text)
)

function translatingLocales() {
  return LOCALES.map(locale => ({ copy: resolveTranslations(locale).messaging.catalog, locale })).filter(
    ({ copy }) => Object.keys(copy.catalogText).length > 0
  )
}

// What a disclosure is for: the hosts a plugin talks to, the files and secrets it keeps, the ports it
// opens. A translation that drops one tells the user less than the English does. A literal is a
// dotted, slashed or assigned name (hosts, paths, KEY=value), an underscore identifier, or a number.
const LITERAL = /[\w-]+(?:[./=][\w<>=,-]+)+|\b\w*_\w+\b|\b\d+\b/g
const literals = (text: string) => [...new Set((text.match(LITERAL) ?? []).map(token => token.replace(/,+$/, '')))]

describe('messaging catalog platform text', () => {
  it('reads the platform rows the catalog offers', () => {
    expect(OFFERED.map(({ name }) => name)).toContain('weixin')
  })

  it('translates every offered summary and disclosure in each locale that translates them', () => {
    const untranslated = translatingLocales().flatMap(({ copy, locale }) =>
      SENTENCES.filter(({ text }) => localizeCatalogPlatformText(text, copy) === text).map(
        ({ field, name }) => `${locale}: ${name} ${field}`
      )
    )

    expect(untranslated).toEqual([])
  })

  it('keeps every host, file, identifier and number the English names', () => {
    const lost = translatingLocales().flatMap(({ copy, locale }) =>
      Object.entries(copy.catalogText).flatMap(([english, translated]) =>
        literals(english)
          .filter(token => !translated.includes(token))
          .map(token => `${locale}: ${token} in "${english.slice(0, 40)}…"`)
      )
    )

    expect(lost).toEqual([])
  })

  it('shows a sentence it has no translation for as the catalog sent it', () => {
    const zh = resolveTranslations('zh').messaging.catalog
    const sentence = 'A platform the catalog added after this build.'

    expect(localizeCatalogPlatformText(sentence, zh)).toBe(sentence)
  })
})
