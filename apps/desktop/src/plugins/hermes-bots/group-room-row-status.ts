/**
 * What a Desktop group chat's sidebar row says about its room, read from the stores the room's own
 * engine writes, never from a chat session's state:
 *
 * - working: the room's drive is running (`group-rounds.ts` sets `running` for its whole span).
 * - paused: a Stop (or "@all stop") holds every member until a mention or "@all resume" releases one,
 *   the rule the room's own hold banner shows (`group-hold-status.tsx`).
 * - needs-you: a member's prompt waits on an answer, which blocks its turn even mid-drive; an @user
 *   mention only once the drive is over, since the other members keep talking meanwhile.
 *
 * A Desktop room's engine runs in this window, so these stores are live. A gateway-hosted room's
 * projection is refreshed only while a window shows that room (`canonical-room-sync.ts`), so its row
 * says nothing rather than something stale.
 */

import { useValue } from '@hermes/plugin-sdk'

import { $groupChats, $groupClarify, $groupNeedsYou } from './group-chat'
import { everyGroupMemberHeld } from './group-membership'
import { groupHasPendingClarify } from './group-turns'
import type { GroupMember } from './types'

export type GroupRoomRowStatus = 'needs-you' | 'paused' | 'working'

export interface GroupRoomSignals {
  /** A member addressed @user since the user last sent to or opened the room. */
  mentioned: boolean
  paused: boolean
  /** A member's clarify question or approval waits on the user. */
  prompted: boolean
  running: boolean
}

/** First match wins: the order is the precedence the doc comment above explains. */
const STATUS_ORDER: readonly (readonly [GroupRoomRowStatus, keyof GroupRoomSignals])[] = [
  ['needs-you', 'prompted'],
  ['working', 'running'],
  ['paused', 'paused'],
  ['needs-you', 'mentioned']
]

export function groupRoomRowStatus(signals: GroupRoomSignals): GroupRoomRowStatus | null {
  return STATUS_ORDER.find(([, signal]) => signals[signal])?.[0] ?? null
}

/** The row status of the room stored under `group`, whose seated members are `members`. */
export function useGroupRoomRowStatus(group: string, members: readonly GroupMember[]): GroupRoomRowStatus | null {
  const room = useValue($groupChats)[group]
  const prompted = groupHasPendingClarify(useValue($groupClarify), group)
  const mentioned = Boolean(useValue($groupNeedsYou)[group])

  if (!room || room.canonical) {
    return null
  }

  return groupRoomRowStatus({
    mentioned,
    paused: everyGroupMemberHeld(room.holds, members),
    prompted,
    running: Boolean(room.running)
  })
}
