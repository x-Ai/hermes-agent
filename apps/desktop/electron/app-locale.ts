/**
 * The language the renderer renders, as it announces it over `hermes:app-locale`. The main process
 * draws its own copy (the native menus in app-menu-copy.ts, the quit confirmation in
 * quit-guard-copy.ts) and each resolves this id to the table it has. Persisted so the first menu of
 * the next launch already matches the window about to appear; before any announcement, the OS
 * locale decides.
 */
import fs from 'node:fs'
import path from 'node:path'

// A BCP 47-shaped id (`ja`, `zh-Hant`, `pt-BR`): the renderer is not trusted to send one.
const LOCALE_ID = /^[a-z]{2,3}(?:-[a-z0-9]{1,8})*$/i

export interface AppLocaleStore {
  current: () => string
  /** Record the renderer's announcement; false when it is malformed or changes nothing. */
  announce: (locale: unknown) => boolean
}

export interface AppLocaleStoreOptions {
  /** `{"locale": …}`; older builds wrote the menu table's id (`en`, `zh`, `zh-hant`), still a valid locale. */
  file: string
  log: (line: string) => void
  osLocale: () => string
  write: (file: string, data: string) => void
}

function localeId(value: unknown): null | string {
  const id = typeof value === 'string' ? value.trim() : ''

  return LOCALE_ID.test(id) ? id : null
}

function readPersisted(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))?.locale
  } catch {
    return null // first launch, or a file that is not JSON
  }
}

export function createAppLocaleStore({ file, log, osLocale, write }: AppLocaleStoreOptions): AppLocaleStore {
  let locale: null | string = null

  const current = () => (locale ??= localeId(readPersisted(file)) ?? localeId(osLocale()) ?? 'en')

  return {
    current,
    announce(next) {
      const id = localeId(next)

      if (!id || id === current()) {
        return false
      }

      locale = id

      try {
        fs.mkdirSync(path.dirname(file), { recursive: true })
        write(file, JSON.stringify({ locale: id }, null, 2))
      } catch (error) {
        log(`[menu] locale persist failed: ${error instanceof Error ? error.message : String(error)}`)
      }

      return true
    }
  }
}
