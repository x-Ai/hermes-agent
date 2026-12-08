/**
 * Pure helpers for carrying a room's explicit `@handle` through the durable
 * record and the gateway `ui_meta` mirror (`group-chat.ts`). Import-free of
 * the room store, like `group-workspace-sync.ts`, so the projection builder
 * and the pull merge can use them without a module cycle. What a handle IS
 * and how a missing one is derived from the room name lives in
 * `group-handle.ts`; here the field is just a bounded string or null.
 *
 * The projection always names `handle` (null when unset): clearing it on one
 * Desktop must reach the others, and a mirror written by an older build
 * simply lacks the key, which the merge reads as "nothing to adopt".
 */

import type { GroupChat } from './types'

export const GROUP_HANDLE_MAX = 64

type GroupHandleField = Pick<GroupChat, 'handle'>

/** The stored form of a room's explicit handle: trimmed, lowercased, bounded;
 *  null when blank. Validity is the reader's business (`groupMentionHandle`
 *  falls back to the derived handle for anything that fails the grammar). */
export function durableGroupHandle(room: GroupHandleField | null | undefined): null | string {
  const raw = typeof room?.handle === 'string' ? room.handle.trim().toLowerCase().slice(0, GROUP_HANDLE_MAX) : ''

  return raw || null
}

/** The compact mirror's view of the handle. */
export function groupHandleProjection(room: GroupHandleField | null | undefined): { handle: null | string } {
  return { handle: durableGroupHandle(room) }
}

/** The handle the publish merge (`mergeGroupChatSyncSnapshots`) writes, by the
 *  picture's rule: the higher revision's, a clear included. On a tie the local
 *  writer's wins when it has one, else the remote's: a clear bumps the
 *  revision, so a tie's null is only a handle this Desktop never learned. A
 *  winner that does not name the key (a mirror an older build wrote) carries
 *  nothing. */
export function pickGroupHandleProjection(
  local: GroupHandleField | null | undefined,
  remote: GroupHandleField | null | undefined,
  localRevision: number,
  remoteRevision: number
): Partial<{ handle: null | string }> {
  const localWins =
    localRevision > remoteRevision || (localRevision === remoteRevision && durableGroupHandle(local) !== null)

  const winner = localWins ? local : remote

  return Object.hasOwn(winner ?? {}, 'handle') ? groupHandleProjection(winner) : {}
}

/** Fold a mirrored room's handle into the local record under the same
 *  `adoptRemote` verdict the picture and the folders use. */
export function mergeGroupHandleField(
  existing: GroupHandleField | null | undefined,
  projected: Partial<GroupHandleField> | null | undefined,
  { adoptRemote }: { adoptRemote: boolean }
): { handle: null | string } {
  const has = Boolean(projected) && Object.prototype.hasOwnProperty.call(projected, 'handle')

  return { handle: adoptRemote && has ? durableGroupHandle(projected) : durableGroupHandle(existing) }
}
