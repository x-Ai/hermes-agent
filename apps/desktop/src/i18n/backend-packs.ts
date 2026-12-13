/**
 * Backend-delivered language packs. A Hermes language-pack plugin (or a user
 * overlay under `$HERMES_HOME/locales/`) ships `<lang>.desktop.yaml`; the
 * gateway serves the flattened strings over `i18n.catalog {lang, surface:
 * 'desktop'}` and the selectable languages over `i18n.languages`. Both land
 * in the app-locale registry under source `backend`, merged over the bundled
 * catalog exactly like a plugin registration.
 *
 * Pure: the caller hands in the JSON-RPC door. Older gateways predate both
 * methods — method-not-found is silence, not an error, and any other failure
 * leaves whatever the registry already holds (never blank the UI over i18n).
 *
 * The reverse direction is `announceClientLocale`: the backend writes copy of
 * its own (error cards, the failed-turn notice, slash replies) and resolves
 * its language from the profile's `display.language`, which the app leaves
 * unset while it infers the locale from the OS — so it is told what this
 * window renders, per connection (`i18n.client_locale`).
 */

import type { LocaleSurface } from '@hermes/shared'
import { isRecord } from '@hermes/shared/i18n'

import { isMissingRpcMethod } from '@/lib/gateway-rpc'

import { isBundledLocale } from './catalog'
import { type AppLocaleRegistration, normalizeLocaleId, replaceAppLocaleSource } from './registry'
import { getRuntimeI18nLocale } from './runtime'

export type BackendLocaleRequest = <T>(method: string, params: Record<string, unknown>) => Promise<T>

/** One row of `i18n.languages` (`agent.i18n.language_options()`). */
export interface BackendLanguageOption {
  id: string
  endonym?: string
  rtl?: boolean
  source?: string
  /** Surfaces some backend layer has strings for. Absent on older backends. */
  surfaces?: LocaleSurface[]
}

/** The backend lists every language it translates for any surface (core,
 *  TUI). A language the Desktop does not bundle renders in English unless the
 *  backend has Desktop strings for it, so only those enter the picker. Rows
 *  without `surfaces` (older backends) are kept. */
function hasDesktopStrings(id: string, row: BackendLanguageOption): boolean {
  return isBundledLocale(id) || !Array.isArray(row.surfaces) || row.surfaces.includes(DESKTOP_SURFACE)
}

/** `i18n.catalog` reply: the pack + overlay layer for one surface, flat. */
export interface BackendLocaleCatalog {
  lang: string
  surface: string
  messages: Record<string, string>
}

export const DESKTOP_SURFACE = 'desktop'

function languageRows(value: unknown): BackendLanguageOption[] {
  const rows = isRecord(value) && Array.isArray(value.languages) ? value.languages : Array.isArray(value) ? value : []

  return rows.filter(
    (row): row is BackendLanguageOption => isRecord(row) && typeof row.id === 'string' && row.id.trim() !== ''
  )
}

function catalogMessages(value: unknown): Record<string, string> {
  if (!isRecord(value) || !isRecord(value.messages)) {
    return {}
  }

  const messages: Record<string, string> = {}

  for (const [key, text] of Object.entries(value.messages)) {
    if (typeof text === 'string') {
      messages[key] = text
    }
  }

  return messages
}

async function tolerant<T>(call: () => Promise<T>): Promise<T | null> {
  try {
    return await call()
  } catch (error) {
    if (!isMissingRpcMethod(error)) {
      console.debug('[i18n] backend language pack unavailable', error)
    }

    return null
  }
}

/**
 * Pull the backend's language list plus the desktop pack for `lang` and swap
 * them into the registry's `backend` layer. `isCurrent` guards the apply: a
 * profile switch or a newer language pick mid-flight must not write a stale
 * pack over the winner's. Resolves whether the backend answered (and its
 * layer is now the registry's).
 */
export async function syncBackendLocalePacks(
  request: BackendLocaleRequest,
  lang: null | string,
  isCurrent: () => boolean = () => true
): Promise<boolean> {
  const wanted = lang ? normalizeLocaleId(lang) : ''

  const [languages, catalog] = await Promise.all([
    tolerant(() => request<unknown>('i18n.languages', {})),
    wanted ? tolerant(() => request<unknown>('i18n.catalog', { lang: wanted, surface: DESKTOP_SURFACE })) : null
  ])

  if (!isCurrent()) {
    return false
  }

  if (languages === null && catalog === null) {
    // Nothing answered (old backend, socket dropped): keep the current layer.
    return false
  }

  const registrations = new Map<string, { id: string } & AppLocaleRegistration>()

  for (const row of languageRows(languages)) {
    const id = normalizeLocaleId(row.id)

    if (id && hasDesktopStrings(id, row)) {
      registrations.set(id, {
        id,
        endonym: typeof row.endonym === 'string' ? row.endonym : undefined,
        rtl: typeof row.rtl === 'boolean' ? row.rtl : undefined
      })
    }
  }

  const messages = catalogMessages(catalog)

  if (wanted && Object.keys(messages).length) {
    const existing = registrations.get(wanted) ?? { id: wanted }
    registrations.set(wanted, { ...existing, translations: messages })
  }

  replaceAppLocaleSource('backend', [...registrations.values()])

  return true
}

/**
 * Tell the connected backend which language this window renders, so the
 * copy it authors for this connection (and for the turns its prompts start)
 * matches the screen instead of the profile's unset `display.language`.
 * Per connection: re-announce on every (re)connect and locale change. Silent
 * on a backend that predates the method.
 */
export async function announceClientLocale(request: BackendLocaleRequest, lang: null | string): Promise<void> {
  await tolerant(() => request<unknown>('i18n.client_locale', { lang: lang ? normalizeLocaleId(lang) : '' }))
}

/**
 * Announce the language this window renders right now. Every socket calls it
 * on every open (`HermesGateway`'s `onOpen`): the claim lives with the
 * backend's transport, so a reconnect after a backend restart or sleep/wake
 * and every registry secondary start without one — and the backend-authored
 * transcript rows that follow (the failed-turn notice, slash replies,
 * refusals) would fall back to the profile's unset `display.language`. The
 * gateway store re-announces to the open sockets when the language changes.
 */
export function announceRuntimeLocale(request: BackendLocaleRequest): void {
  void announceClientLocale(request, getRuntimeI18nLocale())
}
