import { computed } from '@hermes/plugin-sdk'

import { botRosterKey } from './data'
import { $groupChats } from './group-chat'
import { groupMembersOnTurn } from './group-membership'

/** All presence consumers share the exact owners captured by the room driver. */
export const $activeGroupMemberKeys = computed(
  $groupChats,
  rooms =>
    new Set(
      Object.values(rooms).flatMap(room =>
        room.running && !room.tombstone ? groupMembersOnTurn(room).map(member => botRosterKey(member)) : []
      )
    )
)
