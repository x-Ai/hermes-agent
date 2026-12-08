import { afterEach, describe, expect, it } from 'vitest'

import { BOTS_LOCALES } from '@/plugins/hermes-bots/i18n'
import { BOTS_REDESIGN_WORDING } from '@/plugins/hermes-bots/redesign-wording'
import { ID } from '@/plugins/hermes-bots/shared'

import { registerPluginLocales, translatePlugin } from './plugin-i18n'

let dispose = () => {}

afterEach(() => dispose())

const register = () => {
  dispose = registerPluginLocales(ID, BOTS_LOCALES, { redesign: BOTS_REDESIGN_WORDING })
}

// The fork's keys whose arguments are a list or pick a branch rather than a name and a count.
const FORK_ARGS: Record<string, unknown[]> = {
  'group.inGroups': [['Launch crew']],
  'group.routedAttachmentsUnreadable': ['Launch crew', ['brief.pdf']],
  'group.workspaceSource': ['room']
}

const sampleArgs = (path: string, value: unknown, sample: unknown[]) =>
  FORK_ARGS[path] ?? (typeof value === 'function' ? sample : [])

describe('Bot Mode wording per shell', () => {
  it('reads main’s classic wording in classic and the redesign’s nouns in the redesign', () => {
    register()

    expect(translatePlugin(ID, 'en', 'roster.title', [], 'classic')).toBe('Bots')
    expect(translatePlugin(ID, 'en', 'roster.title', [], 'redesign')).toBe('Agents')
    expect(translatePlugin(ID, 'en', 'group.memberCount', [3], 'classic')).toBe('3 bots')
    expect(translatePlugin(ID, 'en', 'group.memberCount', [3], 'redesign')).toBe('3 agents')
    expect(translatePlugin(ID, 'en', 'roster.allGateways', [], 'classic')).toBe('All gateways')
    expect(translatePlugin(ID, 'en', 'roster.allGateways', [], 'redesign')).toBe('All machines')
  })

  it('only rewords keys the base bundles have, in every locale', () => {
    for (const [locale, layer] of Object.entries(BOTS_REDESIGN_WORDING)) {
      const base = BOTS_LOCALES[locale] as Record<string, Record<string, unknown>>

      for (const [namespace, leaves] of Object.entries(layer ?? {})) {
        for (const key of Object.keys(leaves as Record<string, unknown>)) {
          expect(base[namespace]?.[key], `${locale}: ${namespace}.${key}`).toBeDefined()
        }
      }
    }
  })

  it('leaves no classic noun in the redesign’s English wording', () => {
    register()
    const english = BOTS_LOCALES.en as Record<string, Record<string, unknown>>

    for (const [namespace, leaves] of Object.entries(english)) {
      for (const [key, value] of Object.entries(leaves)) {
        const path = `${namespace}.${key}`
        const text = translatePlugin(ID, 'en', path, sampleArgs(path, value, [2, 3, 4]), 'redesign')

        // `[bot:<name>]` is the cron title tag syntax, not copy.
        expect(text.replace(/\[bot:[^\]]*\]/g, ''), path).not.toMatch(/\bbots?\b/i)
      }
    }
  })

  // The redesign names the destructive group chat action "Delete group chat" everywhere it is
  // offered, confirmed, retried or reported; classic keeps "Disband".
  const disbandVerb: Record<string, RegExp> = {
    // "حلّ" alone also means "replaced" (حلّت محل), so match it only on a group chat.
    ar: /(^|\s)حلّ?\s(محادثة|المجموعة|المحادثة|الدردشة)|حلها|حُلّت المجموعة/,
    de: /auflös|aufgelöst|Auflösung/i,
    en: /disband/i,
    es: /disol|disuel/i,
    fr: /dissou|dissol/i,
    ja: /解散/,
    ru: /распус|роспуск/i,
    zh: /解散/,
    'zh-hant': /解散/
  }

  it.each(Object.entries(disbandVerb))('says Delete group chat, never Disband, in the redesign (%s)', (locale, verb) => {
    register()
    const english = BOTS_LOCALES.en as Record<string, Record<string, unknown>>

    for (const namespace of ['group', 'canonical']) {
      for (const [key, value] of Object.entries(english[namespace])) {
        const path = `${namespace}.${key}`
        const text = translatePlugin(ID, locale, path, sampleArgs(path, value, ['Launch crew', 3]), 'redesign')

        expect(text, path).not.toMatch(verb)
      }
    }

    expect(translatePlugin(ID, 'en', 'group.disbandAction', [], 'classic')).toBe('Disband')
  })
})
