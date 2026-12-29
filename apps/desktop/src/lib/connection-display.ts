import { LOCAL_CONNECTION_ID } from '@hermes/shared'

import type { DesktopConnectionsRegistry, DesktopRegistryConnection } from '@/global'
import type { Translations } from '@/i18n'

export const CONNECTION_SEARCH_THRESHOLD = 8

const connectionLabelCollator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base'
})

/** Local stays anchored; every other gateway has one stable, human-readable order. */
export function sortConnectionsForDisplay<T extends Pick<DesktopRegistryConnection, 'id' | 'kind' | 'label'>>(
  connections: readonly T[]
): T[] {
  return [...connections].sort((left, right) => {
    const localOrder = Number(right.kind === 'local') - Number(left.kind === 'local')

    return (
      localOrder ||
      connectionLabelCollator.compare(left.label, right.label) ||
      connectionLabelCollator.compare(left.id, right.id)
    )
  })
}

function normalizeSearchText(value: string): string {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase()
}

/** Search non-secret details users can see or reasonably remember about a gateway. */
export function connectionMatchesQuery(
  connection: DesktopRegistryConnection,
  query: string,
  aliases: readonly string[] = []
): boolean {
  const needles = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean)

  if (needles.length === 0) {
    return true
  }

  const haystack = [
    connection.label,
    connection.kind,
    connection.url,
    connection.host,
    connection.user,
    connection.port == null ? null : String(connection.port),
    connection.org,
    connection.remoteProfile,
    ...aliases
  ]
    .filter((value): value is string => Boolean(value))
    .join(' ')

  const normalizedHaystack = normalizeSearchText(haystack)

  return needles.every(needle => normalizedHaystack.includes(needle))
}

/** Human-readable, non-secret endpoint for on-demand gateway details. */
export function connectionEndpoint(connection: DesktopRegistryConnection): null | string {
  if (connection.kind === 'ssh') {
    const host = connection.host?.trim()

    if (!host) {
      return null
    }

    const authority = `${connection.user?.trim() ? `${connection.user.trim()}@` : ''}${host}`

    return connection.port == null ? authority : `${authority}:${connection.port}`
  }

  return connection.url?.trim() || null
}

/** The local registry label is a stable backend identity, not user-authored
 * copy. Localize it at presentation time while leaving routing data intact. */
export function displayConnectionLabel(
  connection: Pick<DesktopRegistryConnection, 'kind' | 'label'>,
  t: Translations
): string {
  return connection.kind === 'local' ? t.settings.connections.thisDevice || connection.label : connection.label
}

/** A gateway's name as chrome shows it: its registry label, with This device named in the UI language,
 *  else the Webapp host title for the `local` source a registry does not list (the Webapp's one
 *  gateway, the host serving it), else the raw id. */
export function gatewayLabel(
  connectionId: string,
  registry: DesktopConnectionsRegistry | null,
  t: Translations,
  localFallback?: string
): string {
  const registered = registry?.connections.find(connection => connection.id === connectionId)
  const label = registered ? displayConnectionLabel(registered, t) : ''

  return label || (connectionId === LOCAL_CONNECTION_ID ? (localFallback ?? t.settings.gateway.webappHostTitle) : connectionId)
}

// The main process rejects a roster source that misses its enumeration deadline with this exact
// English message (`withEnumerationDeadline` in electron/main.ts), and the `[fleet-roster]` log
// line keeps it as written.
const ROSTER_ENUMERATION_TIMED_OUT = 'roster enumeration timed out'

/** A roster source's error as a hover tip shows it. The enumeration deadline is Desktop's own
 *  message, so it reads in the UI language; any other error is the backend's or the network's
 *  own detail and stays verbatim. */
export function displayRosterSourceError(error: string, t: Translations): string {
  return error === ROSTER_ENUMERATION_TIMED_OUT ? t.profiles.fleet.rosterTimedOut : error
}

/** Full gateway identity for a hover tip without keeping technical routing in chrome. */
export function connectionTooltip(connection: DesktopRegistryConnection, label = connection.label): string {
  const endpoint = connectionEndpoint(connection)

  return endpoint ? `${label}\n${endpoint}` : label
}

/**
 * Display-only same-backend hint: when two registered connections report the
 * same /api/status install_id, they are one physical backend registered under
 * two addresses (hostname + Tailscale IP). Returns the label of the FIRST
 * earlier sibling sharing this connection's id, or null. Never blocks or
 * deletes — dual routes are legitimate failover config; the roster already
 * collapses the duplicate bot rows.
 */
export function sameBackendPeerLabel(
  conn: Pick<DesktopRegistryConnection, 'id' | 'installId'>,
  connections: Pick<DesktopRegistryConnection, 'id' | 'installId' | 'label'>[]
): null | string {
  if (!conn.installId) {
    return null
  }

  for (const other of connections) {
    if (other.id === conn.id) {
      // Only rows AFTER the first occurrence carry the hint, so exactly one
      // of a same-backend pair is annotated (the later-listed one).
      return null
    }

    if (other.installId === conn.installId) {
      return other.label
    }
  }

  return null
}
