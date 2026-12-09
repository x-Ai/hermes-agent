import { useI18n } from '@/i18n'
import type { Locale } from '@/i18n/types'

import { zhSourceText } from './source-text-zh'

/**
 * The page shows the code's own prose: each token file's leading comment, each primitive's one-line
 * use and why a `components/ui` file is not shown. A locale can translate that prose here, keyed by
 * the exact English, so a reworded comment shows its new English until someone translates it again
 * (`source-text.test.ts` names the rows that went stale or are missing). Token names, values and
 * per-token notes stay as the code writes them.
 */
const SOURCE_TEXT: Partial<Record<Locale, Readonly<Record<string, string>>>> = { zh: zhSourceText }

/** `text` in `locale` when a row translates it, else as written. */
export function sourceText(text: string, locale: Locale): string {
  return SOURCE_TEXT[locale]?.[text] ?? text
}

/** `sourceText` bound to the active locale. */
export function useSourceText(): (text: string) => string {
  const { locale } = useI18n()

  return text => sourceText(text, locale)
}
