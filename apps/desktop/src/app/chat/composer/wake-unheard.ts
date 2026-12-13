import { useStore } from '@nanostores/react'

import { useI18n } from '@/i18n'
import type { Translations } from '@/i18n/types'
import { defaultAgentDisplayName } from '@/store/profile'
import { $wakeWord, wakeNoticeReason, wakeWordProblem, wakeWordUnheard } from '@/store/wake-word'

/** "hey josé" -> "Hey José": how the wake switches print a phrase. Words start after whitespace,
 *  not at `\b` (ASCII-only, so it would also capitalise the é in "josé"). */
export function titleCasePhrase(phrase: string): string {
  return phrase.replace(/(^|\s)(\p{L})/gu, (_, space: string, letter: string) => space + letter.toUpperCase())
}

/** What the wake switch says about phrases the ear will not answer to, e.g. "The wake model can't
 *  recognise 'Hey José' (Hermes); …" or "'Hey Team' is also set for b; it opens a" — '' when every
 *  phrase is heard. */
export function useWakeUnheardNotice(): string {
  const { t } = useI18n()
  const wake = useStore($wakeWord)
  const unheard = wakeWordUnheard(wake)
  const c = t.composer
  const unsaved = wake.listening && wake.unsaved ? [c.wakeWordNotSaved(wake.unsaved)] : []
  const quoted = (phrase: string) => `'${titleCasePhrase(phrase)}'`

  const unspelled = unheard
    .filter(entry => entry.reason !== 'taken_by')
    .map(({ phrase, profile }) => `${quoted(phrase)} (${defaultAgentDisplayName(profile)})`)

  const taken = unheard
    .filter(entry => entry.reason === 'taken_by' && entry.taken_by)
    .map(({ phrase, profile, taken_by }) =>
      c.wakeWordPhraseTaken(quoted(phrase), defaultAgentDisplayName(profile), defaultAgentDisplayName(taken_by ?? ''))
    )

  return [...unsaved, ...(unspelled.length ? [c.wakeWordUnspellable(unspelled.join(', '))] : []), ...taken].join(' · ')
}

type ComposerCopy = Translations['composer']

const WAKE_REASON_COPY: Record<string, (c: ComposerCopy) => string> = {
  disabled: c => c.wakeWordClickToEnable,
  disabled_for_surface: c => c.wakeWordReasons.disabledForSurface,
  not_owner: c => c.wakeWordReasons.owned,
  owned: c => c.wakeWordReasons.owned,
  disabled_elsewhere: c => c.wakeWordReasons.disabledElsewhere,
  unheard: c => c.wakeWordReasons.unheard,
  unavailable: c => c.wakeWordReasons.unavailable
}

/** A wake notice in the reader's language: refusal codes from the copy, anything else (the backend's
 *  hints, already in the client's language) as is. */
export function localizeWakeNotice(notice: string, c: ComposerCopy): string {
  const code = wakeNoticeReason(notice)
  const copy = code ? WAKE_REASON_COPY[code] : undefined

  return copy ? copy(c) : notice
}

/** A wake switch's notice: which agent phrases it will not answer to, else why it is not listening. */
export function useWakeNotice(notice: string): string {
  const { t } = useI18n()
  const unheard = useWakeUnheardNotice()

  return unheard || localizeWakeNotice(notice, t.composer)
}

/** Why a wake switch is off or deaf, in the reader's language; '' while it listens fine. */
export function useWakeProblem(): string {
  const wake = useStore($wakeWord)

  return useWakeNotice(wakeWordProblem(wake))
}
