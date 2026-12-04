/**
 * Copy for a member's activity in the room (`group-trace-view.tsx`); the activity itself speaks
 * with the chat's own copy. Composed into `groupCreateCopy`
 * (`i18n_group_create.ts`) so the keys reach components as `b.group.*` without
 * touching upstream's `group:` block. See [[hermes-fork-i18n-scope]].
 */

import { arPlural } from './i18n_plural'

// A type alias, not an interface: `BotsMessages` must stay assignable to the
// SDK's index-signature `PluginMessages`, which an interface member breaks.
export type GroupTraceCopy = {
  /** Older steps dropped from the front to fit the per-entry budget. */
  traceOmitted: (count: number) => string
}

const en: GroupTraceCopy = {
  traceOmitted: count => `${count} earlier ${count === 1 ? 'step' : 'steps'} hidden`
}

const zh: GroupTraceCopy = {
  traceOmitted: count => `已省略较早的 ${count} 步`
}

const zhHant: GroupTraceCopy = {
  traceOmitted: count => `已省略較早的 ${count} 步`
}

const ja: GroupTraceCopy = {
  traceOmitted: count => `以前の ${count} ステップを省略`
}

const ru: GroupTraceCopy = {
  traceOmitted: count => `Скрыто ранних шагов: ${count}`
}

const ar: GroupTraceCopy = {
  traceOmitted: count =>
    arPlural(count, {
      one: 'خطوة سابقة واحدة مخفية',
      two: 'خطوتان سابقتان مخفيتان',
      few: '# خطوات سابقة مخفية',
      many: '# خطوة سابقة مخفية',
      other: '# خطوة سابقة مخفية'
    })
}

export const groupTraceCopy: Record<'ar' | 'en' | 'ja' | 'ru' | 'zh' | 'zh-hant', GroupTraceCopy> = {
  ar,
  en,
  ja,
  ru,
  zh,
  'zh-hant': zhHant
}
