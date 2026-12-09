// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { tokenFamilies } from '@/lib/design-tokens'

import { GALLERY, NOT_SHOWN } from './registry'
import { zhSourceText } from './source-text-zh'

// Read from disk: under vitest the page's `?raw` CSS imports come back empty.
const TOKENS = resolve(process.cwd(), 'src/app/redesign/tokens')

const families = tokenFamilies(
  Object.fromEntries(
    readdirSync(TOKENS)
      .filter(file => file.endsWith('.css'))
      .map(file => [file.slice(0, -4), readFileSync(resolve(TOKENS, file), 'utf8')])
  )
)

/** Every sentence of source prose the page shows, as the code writes it today. */
const SHOWN = new Set(
  [...families.map(family => family.about), ...GALLERY.map(entry => entry.use), ...Object.values(NOT_SHOWN)].filter(
    Boolean
  )
)

/** What a translation must carry over unchanged: code spans, CSS names, paths, identifiers, figures. */
const LITERAL =
  /`[^`]+`|--[\w-]+|[\w./*-]+\.(?:css|ts|py|md)\b|<[^>]+>|§[\d.]+|⌘K|\b[a-z]+[A-Z]\w*|\b[A-Z][a-z]+[A-Z]\w*|\b[\w-]+-\*|\d+(?::\d+)?(?:px)?/g

describe('design system source prose (zh)', () => {
  it('translates every sentence the page shows and keeps no row for one it no longer shows', () => {
    expect(
      [...SHOWN].filter(text => !zhSourceText[text]),
      'untranslated'
    ).toEqual([])
    expect(
      Object.keys(zhSourceText).filter(text => !SHOWN.has(text)),
      'stale: the code reworded or dropped these'
    ).toEqual([])
  })

  it('keeps every code span, path, identifier and number of the English', () => {
    const lost = Object.entries(zhSourceText).flatMap(([english, zh]) =>
      [...new Set(english.match(LITERAL) ?? [])]
        .filter(literal => !zh.includes(literal))
        .map(literal => `${literal} ← ${english}`)
    )

    expect(lost).toEqual([])
  })
})
