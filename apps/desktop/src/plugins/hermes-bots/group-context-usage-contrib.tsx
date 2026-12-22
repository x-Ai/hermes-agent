/**
 * Wires the room's context readout into the statusbar: while a group room's
 * main-window tab is in front, the core context chip shows the fullest
 * member's occupancy and opens the per-member panel (`STATUSBAR_CONTEXT_USAGE_AREA`
 * contract), and the member sessions' `message.complete` / `session.usage`
 * frames keep the readings live between turn polls.
 *
 * Feature-detected: a desktop whose SDK predates the override area keeps the
 * focused session's chip — the readings are still collected, so the room's
 * compress action and a future shell both find them.
 */

import * as sdk from '@hermes/plugin-sdk'
import { host, type PluginContext } from '@hermes/plugin-sdk'

import { $canonicalGroupBindings } from './canonical-group-registry'
import { $botMeta, $lastRoster } from './data'
import { $groupChats } from './group-chat'
import {
  $groupRoomInFront,
  groupContextChipStores,
  groupUsageMemberKey,
  recordGroupSessionUsageEvent,
  refreshGroupSessionUsage,
  resolveGroupContextTarget,
  trackGroupRoomInFront
} from './group-context-usage'
import { GroupContextUsagePanel } from './group-context-usage-panel'
import { groupChatMemberBots } from './group-membership'

/** Frames that carry a session's `usage` keyed by runtime id. */
const USAGE_EVENTS = ['message.complete', 'session.usage'] as const

/** Measure unmeasured member sessions when a group room tab is in front so Portal
 *  statusbar chips (which hide while their label is `—`) hydrate without requiring
 *  a click on the hidden context-usage chip. Deduplicated by `(group, sessions, members)`
 *  so ordinary room log polls never repeat RPCs. */
function hydrateFrontGroupContextUsage(): () => void {
  let lastGroup: null | string = null
  let lastKey = ''

  const sync = () => {
    const front = $groupRoomInFront.get()

    if (!front) {
      lastGroup = null
      lastKey = ''

      return
    }

    const connectionId = host.state?.connectionId?.get() ?? ''
    const profile = host.state?.gatewayProfile?.get() ?? ''
    const target = resolveGroupContextTarget(
      front,
      $groupChats.get(),
      $canonicalGroupBindings.get(),
      connectionId,
      profile
    )

    if (!target?.room?.sessions) {
      return
    }

    const sessionsKey = Object.entries(target.room.sessions)
      .filter(([, stored]) => typeof stored === 'string' && Boolean(stored))
      .map(([key, stored]) => `${key}=${stored as string}`)
      .sort()
      .join('\n')

    if (!sessionsKey) {
      return
    }

    const members = groupChatMemberBots(target.group, $lastRoster.get(), $botMeta.get())
    const membersKey = members
      .filter(member => !member.sourceMissing && member.sourceReachable !== false)
      .map(member => groupUsageMemberKey(target.group, member, target.room))
      .sort()
      .join('\n')

    if (!membersKey) {
      return
    }

    const nextKey = `${target.group}\0${sessionsKey}\0${membersKey}`

    if (target.group === lastGroup && nextKey === lastKey) {
      return
    }

    lastGroup = target.group
    lastKey = nextKey
    void refreshGroupSessionUsage(target.group, members, { onlyMissing: true })
  }

  const unsubscribes: Array<() => void> = [
    $groupRoomInFront.listen(sync),
    $groupChats.listen(sync),
    $canonicalGroupBindings.listen(sync),
    $lastRoster.listen(sync),
    $botMeta.listen(sync)
  ]

  if (typeof host.state?.connectionId?.listen === 'function') {
    unsubscribes.push(host.state.connectionId.listen(sync))
  }

  if (typeof host.state?.gatewayProfile?.listen === 'function') {
    unsubscribes.push(host.state.gatewayProfile.listen(sync))
  }

  sync()

  return () => {
    lastGroup = null
    lastKey = ''

    for (const stop of unsubscribes.splice(0)) {
      stop()
    }
  }
}

export function startGroupContextUsage(ctx: PluginContext): () => void {
  const stops: Array<() => void> = [trackGroupRoomInFront(), hydrateFrontGroupContextUsage()]
  const area = (sdk as { STATUSBAR_CONTEXT_USAGE_AREA?: unknown }).STATUSBAR_CONTEXT_USAGE_AREA

  if (typeof area === 'string') {
    stops.push(
      ctx.register({
        id: 'group-context-usage',
        area,
        data: { ...groupContextChipStores(), panel: () => <GroupContextUsagePanel /> }
      })
    )
  }

  if (typeof host.onEvent === 'function') {
    for (const type of USAGE_EVENTS) {
      stops.push(
        host.onEvent(type, event => recordGroupSessionUsageEvent(event as { payload?: unknown; session_id?: string }))
      )
    }
  }

  return () => {
    for (const stop of stops.splice(0)) {
      try {
        stop()
      } catch {
        /* already retired with the plugin */
      }
    }
  }
}
