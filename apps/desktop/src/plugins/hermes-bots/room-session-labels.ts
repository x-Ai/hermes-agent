/**
 * Captions for a room member's hidden session.
 *
 * Each member runs a room in a hidden session titled `Group: <roomId> · <threadId>` (a hosted
 * room's is `Group: <room_id>`, a pre-roomId room's `Group: <room name>`). That title is the
 * identity the room resumes by and the backend parses, so it never changes; but a surface that
 * opens one as a tab (Inbox, Library, a notification) showed it raw, ids and all. This publishes
 * a labeler through `host.setSessionTitleLabeler`, so those surfaces read
 * `<room name> · <bot name>` while the stored title stays exactly as the room wrote it.
 */
import { host } from '@hermes/plugin-sdk'

import { $botMeta, $lastRoster } from './data'
import { $groupChats, groupChatDisplayName, type GroupChatRoom, isCanonicalGroupKey } from './group-chat'
import { groupChatMemberBots } from './group-membership'
import { displayName } from './labels'
import { botRosterMeta } from './routing'
import { ID } from './shared'
import type { BotMeta, RosterRow } from './types'

const ROOM_TITLE_PREFIX = 'Group: '

interface RoomTitleLabel {
  /** Member display names keyed by profile — the profile a member session is stored under. */
  members: Record<string, string>
  name: string
}

/** Every key a room's member sessions may be titled by, mapped to the room's names. */
export function roomSessionLabelIndex(
  rooms: Readonly<Record<string, GroupChatRoom>>,
  roster: RosterRow[],
  metaByName: Record<string, BotMeta>
): Map<string, RoomTitleLabel> {
  const index = new Map<string, RoomTitleLabel>()

  for (const [group, room] of Object.entries(rooms || {})) {
    if (!room || room.tombstone) {
      continue
    }

    const members: Record<string, string> = {}

    for (const bot of groupChatMemberBots(group, roster, metaByName)) {
      if (bot?.name && !members[bot.name]) {
        members[bot.name] = displayName(bot, botRosterMeta(bot, metaByName))
      }
    }

    const label = { members, name: groupChatDisplayName(group, room) }
    const keys = [room.roomId, room.canonical?.roomId, isCanonicalGroupKey(group) ? '' : group]

    for (const key of keys) {
      if (key && !index.has(key)) {
        index.set(key, label)
      }
    }
  }

  return index
}

/** The caption for a member session's stored title, or null when no known room owns it. The
 *  longest matching key wins, so a legacy room NAME that prefixes another room's key can't claim
 *  that room's sessions. A lineage suffix (`#2`) stays matched to its room. */
export function roomSessionLabel(
  index: ReadonlyMap<string, RoomTitleLabel>,
  row: { profile: string; title: string }
): null | string {
  if (!row.title.startsWith(ROOM_TITLE_PREFIX)) {
    return null
  }

  const rest = row.title.slice(ROOM_TITLE_PREFIX.length)
  let best: [string, RoomTitleLabel] | null = null

  for (const [key, label] of index) {
    const owns = rest === key || rest.startsWith(`${key} · `) || rest.startsWith(`${key} #`)

    if (owns && (!best || key.length > best[0].length)) {
      best = [key, label]
    }
  }

  if (!best) {
    return null
  }

  const { members, name } = best[1]

  return `${name} · ${members[row.profile] || row.profile}`
}

/** Keep the published labeler in step with room names and the roster. Republishes only when a
 *  name changes: room logs churn on every message, and each publish re-renders the tab strip. */
export function startRoomSessionLabels(): () => void {
  let published = ''

  const publish = () => {
    if (typeof host.setSessionTitleLabeler !== 'function') {
      return
    }

    const index = roomSessionLabelIndex($groupChats.get(), $lastRoster.get(), $botMeta.get())
    const signature = JSON.stringify([...index])

    if (signature === published) {
      return
    }

    published = signature
    host.setSessionTitleLabeler(ID, index.size ? row => roomSessionLabel(index, row) : null)
  }

  publish()
  const stops = [$groupChats.listen(publish), $lastRoster.listen(publish), $botMeta.listen(publish)]

  return () => {
    stops.forEach(stop => stop())
    host.setSessionTitleLabeler?.(ID, null)
  }
}
