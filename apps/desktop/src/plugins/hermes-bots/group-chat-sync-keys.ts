/**
 * The identity keys the room mirror's merges (`group-chat.ts`) dedupe log entries and members
 * by. Pure functions of one entry or member.
 */

import { botRosterKey } from './data'
import { gatewayGroupEngine } from './group-engine'
import type { GroupChat, GroupMember, GroupMessage } from './types'

export function groupChatSyncEntryKey(entry: GroupMessage) {
  if (entry?.id) {
    return `id:${String(entry.id)}`
  }

  return JSON.stringify([
    Number(entry?.at || 0),
    String(entry?.from?.kind || ''),
    String(entry?.from?.name || ''),
    String(entry?.from?.source || ''),
    // Threadless entries (pre-thread rooms, older Desktop builds) get
    // SYNTHETIC `legacy-N` ids from assignLegacyThreads. Those ids are
    // position-derived — not stable across a gateway round-trip (the
    // projection copy may be threadless or numbered differently). Collapse
    // the whole synthetic family to one bucket, or the merge duplicates
    // every id-less entry — shifting watermarks and manufacturing phantom
    // member turns that re-submit into busy sessions.
    String(entry?.thread || 'legacy').replace(/^legacy-\d+$/, 'legacy'),
    String(entry?.text || '')
  ])
}

/** Members dedupe on durable identity — the same (connectionId, name) pair
 *  botRosterKey seats them by everywhere else. `connectionLabel` and `handle`
 *  are display strings each machine re-derives (a connection rename, an older
 *  build with no handle), so keying on them seats one bot twice; both copies
 *  then answer to a single groupMemberKey in watermarks/sessions/stranded and
 *  the round engine gives that bot two turns. Deliberately unconditional,
 *  unlike groupMemberKey: the projection stamps `remoteSource` onto members it
 *  merges in, so a scoped/unscoped branch would fork a member from its own
 *  previously-merged copy. */
export function groupChatSyncMemberKey(member: GroupMember) {
  return botRosterKey(member)
}

/** Keys of the members this Desktop seated itself (never copied in). */
export function groupChatSeatedHere(members: GroupMember[] | undefined) {
  return new Set((Array.isArray(members) ? members : []).filter(member => !member?.mirrored).map(groupChatSyncMemberKey))
}

export function mirroredMark(seatedHere: Set<string>, member: GroupMember) {
  return seatedHere.has(groupChatSyncMemberKey(member)) ? {} : { mirrored: true as const }
}

/** Whether a Desktop room carries user-configured settings worth mirroring before its first message. */
export function hasDurableDesktopSettings(room: GroupChat): boolean {
  return Boolean(
    room.roomId &&
      (room.workspace ||
        Object.keys(room.memberWorkspaces || {}).length > 0 ||
        room.maxRounds != null ||
        room.maxMessages != null ||
        room.handle ||
        room.image ||
        room.holdDetection === false)
  )
}

/** Apply remote/durable tombstones to merged rooms without letting legacy `name:` tombstones delete `roomId` rooms. */
export function applyRemoteGroupTombstones(
  rooms: Record<string, GroupChat>,
  deleted: Record<string, number>,
  preserved: ReadonlySet<string>
): void {
  const localByRoomId = new Map<string, string>()

  for (const [name, room] of Object.entries(rooms)) {
    if (typeof room?.roomId === 'string' && room.roomId) {
      localByRoomId.set(room.roomId, name)
    }
  }

  for (const [key, deletedAt] of Object.entries(deleted)) {
    const deletedRoomId = key.startsWith('id:') ? key.slice(3) : null

    const targetName =
      deletedRoomId && localByRoomId.has(deletedRoomId)
        ? localByRoomId.get(deletedRoomId)
        : key.startsWith('name:')
          ? key.slice(5)
          : null

    if (!targetName || gatewayGroupEngine(rooms[targetName]).engine) {
      continue
    }

    if (deletedRoomId) {
      delete rooms[targetName]
    } else if (!preserved.has(targetName) && !rooms[targetName]?.roomId) {
      const deletedRevision = Math.max(0, Number(deletedAt || 0))

      if (deletedRevision >= Number(rooms[targetName]?.syncRevision || 0)) {
        delete rooms[targetName]
      }
    }
  }
}
