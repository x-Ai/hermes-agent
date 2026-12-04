/**
 * The room's working line while a turn runs. Each member whose activity is live gets its own typing
 * row with that activity under it, drawn by the chat's renderer (`group-trace-view.tsx`), oldest turn
 * first, so parallel members never mix. The member on turn without activity yet keeps the plain
 * typing row (`group-chat-legacy-parts.tsx`), and a wait for the user's answer keeps its line. Split
 * out of `GroupChatWorkspace`, which sits at the code-health line cap.
 */

import type { ReactNode } from 'react'

import type { GroupActivityEntry } from './group-activity'
import { LegacyTypingRow, LegacyWorkingRow, workingSince } from './group-chat-legacy-parts'
import { groupMemberKey } from './group-membership'
import { GroupLiveActivity, useGroupLiveActivities } from './group-trace-view'
import { useBots } from './i18n'
import { displayName } from './labels'
import { botRosterMeta } from './routing'
import type { BotMeta, GroupMember } from './types'

interface GroupWorkingLineProps {
  /** The room's activity log: a typing row's elapsed time counts from the member's latest `working`. */
  activity: GroupActivityEntry[]
  allMeta: Record<string, BotMeta>
  avatar: (turn: GroupMember) => ReactNode
  group: string
  /** The room's members, to name and draw the member behind each live activity. */
  members: GroupMember[]
  room: { members?: GroupMember[]; running?: boolean; turn?: GroupMember | null }
  /** A member's question or command approval is waiting on the user. */
  waiting: boolean
}

export function GroupWorkingLine({ activity, allMeta, avatar, group, members, room, waiting }: GroupWorkingLineProps) {
  const b = useBots()
  const lives = useGroupLiveActivities(group)

  if (!room.running) {
    return null
  }

  const nameOf = (member: GroupMember) => displayName(member, botRosterMeta(member, allMeta))
  const roster = [...members, ...(room.members ?? [])]

  const shown = lives.flatMap(entry => {
    const member = roster.find(candidate => groupMemberKey(candidate) === entry.memberKey)

    return member ? [{ entry, member }] : []
  })

  const turnKey = room.turn ? groupMemberKey(room.turn) : null
  const turnShown = shown.some(({ member }) => groupMemberKey(member) === turnKey)

  return (
    <>
      {shown.map(({ entry, member }) => (
        <LegacyTypingRow
          avatar={avatar(member)}
          key={entry.memberKey}
          name={nameOf(member)}
          since={workingSince(activity, member) ?? entry.startedAt}
        >
          <GroupLiveActivity entry={entry} previewOnly={Boolean(member.remoteSource)} />
        </LegacyTypingRow>
      ))}
      {waiting || !shown.length || (room.turn && !turnShown) ? (
        <LegacyWorkingRow
          activity={activity}
          avatar={avatar}
          clarifying={waiting}
          labels={{ roomWorking: b.group.roomWorking, waitingForAnswer: b.group.waitingForAnswer }}
          nameOf={nameOf}
          running
          turn={turnShown ? null : room.turn}
        />
      ) : null}
    </>
  )
}
