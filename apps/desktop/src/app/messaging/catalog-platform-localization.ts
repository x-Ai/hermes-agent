import type { Translations } from '@/i18n'

type CatalogCopy = Translations['messaging']['catalog']

/** The catalog API sends each platform row's summary and disclosure as English sentences cut from
 *  its plugin-catalog description (`hermes_cli/catalog_platform_listing.py`). Show the locale's
 *  translation of a sentence it knows (`catalogText`, filled from `@hermes/shared/catalog-platform-text`);
 *  a new or reworded sentence stays visible verbatim. */
export function localizeCatalogPlatformText(text: string, copy: CatalogCopy): string {
  return Object.hasOwn(copy.catalogText, text) ? copy.catalogText[text] : text
}
