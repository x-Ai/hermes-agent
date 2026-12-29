/**
 * New group chat's choice between a gateway-hosted room and a Desktop room, with
 * upstream's bots-from-other-computers rooms (`canonical-group-peers.ts`) folded in.
 *
 * Upstream seats a bot from another computer in a room on the gateway here when that
 * gateway seats peers and the bot's own gateway can lend it (`gateway-peer`), and
 * otherwise refuses or waits. This fork never waits on the group driver and makes a
 * Desktop room whenever the gateway here cannot host one, and it hosts a room only on a
 * gateway that keeps this fork's room settings (`room_settings`): the room's folder,
 * @handle and stop-detection setting live there. So a selection with bots on other
 * computers becomes a hosted room only on such a gateway, after every lender answered;
 * anything else is a Desktop room, as before.
 */

import type { GroupCapabilityState, GroupCreationEngine, GroupCreationPlan } from './canonical-group-capabilities'
import {
  connectionName,
  groupCreationEngine,
  groupExecutionMode,
  groupSeatsPeers,
  groupSpansConnections,
  revalidateGroupCreation
} from './canonical-group-capabilities'
import { chooseGroupHost, type GroupHostPlan, revalidateGroupHost } from './canonical-group-host'
import type { CanonicalGroupMessages } from './canonical-group-locales'
import { createGroupAcrossConnections, needsSignIn, readPeerTargets, seatsSavedMachines } from './canonical-group-peers'
import { refreshGatewayGroupRooms, registerCanonicalGroup } from './canonical-group-registry'
import type { CanonicalGroupRoute, CanonicalRoomMember, GroupCreationIntent } from './canonical-groups'
import { canonicalGroupRequest, createCanonicalGroup } from './canonical-groups'
import {
  applyCanonicalCreationSettings,
  canCreateCanonicalRoom,
  type CanonicalRoomSettingsPatch,
  createCanonicalRoomWithSettings
} from './canonical-room-actions'
import { seedCreatedCanonicalRoom, syncCanonicalRoom } from './canonical-room-sync'
import { uniqueGroupChatName } from './group-chat'
import { durableGroupChatMembers, liveGroupChatNames } from './group-membership'
import type { RosterRow } from './types'

/** What New group chat shows and creates for a selection. Upstream never plans a Desktop-driven
 *  room any more; this fork keeps `desktop` for every selection the gateway here cannot host. */
export type GroupCreateEngine =
  | Extract<GroupCreationEngine, 'checking' | 'gateway' | 'gateway-peer' | 'unavailable'>
  | 'desktop'

/** Peer-plan reasons that hold Create back until Retry: a lender that could not be read, a bot whose
 *  computer is not connected, or one whose computer now runs another Hermes installation. Any other
 *  lender reason means it answered and cannot lend its bot yet, which keeps a Desktop room here. */
const PEER_PLAN_WAITS = new Set(['unreachable', 'route_unavailable', 'peer_gateway_changed'])

/** Whether a `groups.capabilities` answer comes from a gateway that keeps this fork's room settings. */
export function hostsRoomSettings(snapshot: unknown): boolean {
  const features = snapshot && typeof snapshot === 'object' ? (snapshot as { features?: unknown }).features : undefined

  return Array.isArray(features) && features.includes('room_settings')
}

/** Whether the gateway answering `snapshot` can host a room seating bots from other computers the
 *  way this fork hosts rooms: it seats peers (upstream's `groupSeatsPeers`) and keeps room settings. */
export function hostsPeerRooms(snapshot: unknown): boolean {
  return groupSeatsPeers(snapshot) && hostsRoomSettings(snapshot)
}

/** Whether a gateway answering `snapshot` can host rooms here: either it keeps this fork's room
 *  settings or it supports upstream's zero-setup saved-machine peer rooms. */
export function hostsHostedRoom(snapshot: unknown): boolean {
  return hostsRoomSettings(snapshot) || seatsSavedMachines(snapshot)
}

/** Upstream's multi-machine `GroupHostPlan`, read with this fork's room-settings & Desktop fallback:
 *  a chosen remote host or a local host supporting room settings / saved-machine links runs the room
 *  on that gateway; a hostable peer plan blocked on reachability/sign-in/route waits for Retry;
 *  any legacy gateway or lender setup refusal falls back to a Desktop room. */
export function hostCreateEngine(
  plan: GroupHostPlan,
  selection: RosterRow[],
  connectionId: null | string,
  activeSnapshot: unknown
): GroupCreateEngine {
  if (plan.engine === 'gateway' || plan.engine === 'gateway-peer') {
    const onActive = !plan.host || plan.host.connectionId === connectionId

    return !onActive || hostsHostedRoom(plan.snapshot ?? activeSnapshot) ? plan.engine : 'desktop'
  }

  if (plan.engine === 'checking') {
    const spans = groupSpansConnections(selection, connectionId)

    return selection.length >= 2 && (spans || hostsHostedRoom(activeSnapshot)) ? 'checking' : 'desktop'
  }

  const canSeatPeersHere = hostsPeerRooms(activeSnapshot) || seatsSavedMachines(activeSnapshot)
  const retryableWait = PEER_PLAN_WAITS.has(plan.reason ?? '') || Boolean(plan.reason && needsSignIn(plan.reason))

  if (plan.engine === 'unavailable' && retryableWait && canSeatPeersHere && groupSpansConnections(selection, connectionId)) {
    return 'unavailable'
  }

  return 'desktop'
}

/** Before creating a Desktop room spanning connections on a peer-capable gateway, re-check whether
 *  a gateway host can now run it (so a stale Desktop fallback refreshes for another deliberate Create). */
export async function hostedPeerHostNowPossible(
  route: CanonicalGroupRoute,
  selection: RosterRow[]
): Promise<boolean> {
  try {
    const snapshot = await canonicalGroupRequest<unknown>(route, 'groups.capabilities')

    if (!hostsPeerRooms(snapshot) && !seatsSavedMachines(snapshot)) {
      return false
    }

    const plan = await chooseGroupHost(selection, route, snapshot)

    return hostCreateEngine(plan, selection, route.connectionId, snapshot) === 'gateway-peer'
  } catch {
    return false
  }
}

/** Human-readable name for the host chosen for a new group chat. */
export function hostOwnerLabel(
  roster: RosterRow[],
  connectionId: null | string,
  hostId: null | string,
  thisDevice: string
): string {
  const matched = roster.find(bot => (bot.connectionId ?? connectionId) === hostId && bot.connectionLabel)

  return connectionName(matched, thisDevice) || (hostId === 'local' ? thisDevice : hostId || thisDevice)
}

export interface HostedGroupRoomDraft {
  capability: GroupCapabilityState | null
  entered: string
  fallback: string
  intent: GroupCreationIntent
  labels: CanonicalGroupMessages
  onStalePlan: () => void
  plan: GroupHostPlan
  route: CanonicalGroupRoute
  selection: RosterRow[]
  sentName: (name: string) => string
  settings: CanonicalRoomSettingsPatch
  source: string
}

function hasCustomRoomSettings(settings: CanonicalRoomSettingsPatch): boolean {
  return Boolean(
    settings.handle ||
      settings.workspace ||
      settings.max_rounds !== undefined ||
      settings.max_messages !== undefined ||
      settings.turn_timeout_minutes !== undefined
  )
}

/** Revalidate the chosen host plan, create the room on its gateway, seed its projection, and apply
 *  custom room settings when the host supports `room_settings`. Returns null if the window left the
 *  source that approved creation. */
export async function createHostedGroupRoom(draft: HostedGroupRoomDraft): Promise<HostedPeerRoom | null> {
  const { capability, entered, fallback, intent, labels, onStalePlan, plan, route, selection, sentName, settings, source } = draft

  const {
    engine: fresh,
    host: home,
    selection: freshSelection,
    snapshot: hostSnapshot,
    targets,
    sourceCurrent
  } = await revalidateGroupHost(route, capability, source, selection, plan, labels.driverUnavailable).catch(error => {
    onStalePlan()
    throw error
  })

  if (!sourceCurrent()) {
    throw new Error(labels.driverUnavailable)
  }

  const members = durableGroupChatMembers(freshSelection)

  const created =
    fresh === 'gateway-peer'
      ? await createGroupAcrossConnections(home, entered, members, targets, intent, sentName)
      : {
          ...(await createCanonicalGroup(home, entered, members, intent, typed =>
            uniqueGroupChatName(typed || fallback, new Set(liveGroupChatNames()))
          )),
          unjoined: []
        }

  if (!sourceCurrent()) {
    return null
  }

  const key = registerCanonicalGroup(home, created.room)
  seedCreatedCanonicalRoom(key, created.binding, created.room)

  if (hostsRoomSettings(hostSnapshot) && hasCustomRoomSettings(settings)) {
    await applyCanonicalCreationSettings(created.binding, settings)
    await syncCanonicalRoom(key, created.binding, { full: true })
  }

  refreshGatewayGroupRooms()

  return { key, unjoined: created.unjoined }
}

/** If Create ran while the dialog's initial `groups.capabilities` read was still in flight, check
 *  the local gateway directly before falling back to a Desktop room so a fast click on a
 *  settings-capable gateway still creates a hosted room. */
export async function createLocalHostedIfReady(
  route: CanonicalGroupRoute,
  entered: string,
  selected: RosterRow[],
  settings: CanonicalRoomSettingsPatch,
  intent: GroupCreationIntent,
  sentName: (name: string) => string
): Promise<string | null> {
  if (!(await canCreateCanonicalRoom(route, selected))) {
    return null
  }

  return createCanonicalRoomWithSettings(route, entered, selected, settings, intent, sentName)
}

/** What New group chat shows for a multi-machine `GroupHostPlan` under this fork's engine rules. */
export function hostCreateView(
  plan: GroupHostPlan,
  engine: GroupCreateEngine,
  selection: RosterRow[],
  connectionId: null | string,
  activeSnapshot: unknown
) {
  const spans = groupSpansConnections(selection, connectionId)
  const peerHome = hostsPeerRooms(activeSnapshot) || seatsSavedMachines(activeSnapshot)

  return {
    hosted: engine === 'gateway' || engine === 'gateway-peer',
    noteReason: peerHome && spans ? plan.reason : undefined,
    retry:
      engine === 'unavailable' ||
      (spans && (plan.reason === 'owner_unavailable' || plan.reason === 'unreachable')),
    spans,
    waits: engine === 'checking' || engine === 'unavailable'
  }
}

/** Upstream's `plan` for `selection`, read the way this fork creates rooms. */
export function groupCreateEngine(
  plan: GroupCreationPlan,
  selection: RosterRow[],
  connectionId: null | string,
  snapshot: unknown
): GroupCreateEngine {
  if (!groupSpansConnections(selection, connectionId)) {
    return plan.engine === 'gateway' && hostsRoomSettings(snapshot) ? 'gateway' : 'desktop'
  }

  if (!hostsPeerRooms(snapshot)) {
    return 'desktop'
  }

  if (plan.engine === 'gateway-peer' || plan.engine === 'checking') {
    return plan.engine
  }

  // Upstream refuses a lender that answered but cannot lend its bot; this fork runs that room here.
  return plan.engine === 'unavailable' && PEER_PLAN_WAITS.has(plan.reason ?? '') ? 'unavailable' : 'desktop'
}

/** Before a Desktop room with bots on other computers, ask the gateway here once more whether it
 *  can now host that room (upstream refreshes a changed plan before another deliberate Create). A
 *  read that fails keeps the Desktop room: this fork's creation never waits on the gateway. */
export async function hostedPeerRoomNowPossible(route: CanonicalGroupRoute, selection: RosterRow[]): Promise<boolean> {
  try {
    const snapshot = await canonicalGroupRequest<unknown>(route, 'groups.capabilities')

    if (!hostsPeerRooms(snapshot)) {
      return false
    }

    const targets = await readPeerTargets(selection, route.connectionId)
    const plan = groupCreationEngine(groupExecutionMode(snapshot), selection, route.connectionId, snapshot, targets)

    return groupCreateEngine(plan, selection, route.connectionId, snapshot) === 'gateway-peer'
  } catch {
    return false
  }
}

export interface HostedPeerRoomDraft {
  capability: GroupCapabilityState | null
  /** One creation attempt's wire payload, kept while a reply is uncertain (Retry resends it). */
  intent: GroupCreationIntent
  labels: CanonicalGroupMessages
  /** The name as entered, blank when left empty: with the picked bots it keys the request. */
  name: string
  /** Called when the plan changed since the dialog showed it, so the dialog reads it again. */
  onStalePlan: () => void
  route: CanonicalGroupRoute
  selection: RosterRow[]
  /** The room name sent, from the entered one, once per request (a blank one is filled from the
   *  bots' names), so a retry after a lost reply resends the first attempt's name. */
  sentName?: (name: string) => string
  settings: CanonicalRoomSettingsPatch
  source: string
}

/** A hosted room New group chat made: its key, and each bot from another computer that did not join. */
export interface HostedPeerRoom {
  key: string
  unjoined: { member: CanonicalRoomMember; error: unknown }[]
}

/** Re-read the plan, create the room on the gateway here, seat each bot from another computer
 *  through its own gateway, then apply the draft's room settings. A bot that did not join is
 *  named on the opened room's member row, which says why and offers Retry, and in New group chat's
 *  one notice (so a failed seat is never silent); the room opens anyway. Returns the room, or null
 *  when the window left the source that approved it (the room then stays on its owner, unopened). */
export async function createHostedPeerRoom(draft: HostedPeerRoomDraft): Promise<HostedPeerRoom | null> {
  const { capability, intent, labels, name, route, selection, sentName, settings, source } = draft

  const { targets, sourceCurrent } = await revalidateGroupCreation(
    route,
    capability,
    source,
    selection,
    'gateway-peer',
    labels.driverUnavailable
  ).catch(error => {
    draft.onStalePlan()
    throw error
  })

  if (!sourceCurrent()) {
    throw new Error(labels.driverUnavailable)
  }

  const created = await createGroupAcrossConnections(
    route,
    name,
    durableGroupChatMembers(selection),
    targets,
    intent,
    sentName
  )

  if (!sourceCurrent()) {
    return null
  }

  const key = registerCanonicalGroup(route, created.room)
  await applyCanonicalCreationSettings(created.binding, settings)
  refreshGatewayGroupRooms()

  return { key, unjoined: created.unjoined }
}

/** Whether upstream's peer-room plan decides how `selection` runs here: it spans machines and the
 *  gateway here seats peers with this fork's room settings. Only then does a lender's reason for
 *  not hosting its bot explain why the room runs on this Desktop. */
function peerRoomsApply(selection: RosterRow[], connectionId: null | string, snapshot: unknown): boolean {
  return groupSpansConnections(selection, connectionId) && hostsPeerRooms(snapshot)
}

export interface HostedPeerStep {
  draft: Omit<HostedPeerRoomDraft, 'route'>
  engine: GroupCreateEngine
  /** Before a Desktop room spanning machines, on a gateway that answered: look again first. */
  refresh: boolean
  route: CanonicalGroupRoute | null
}

/** What upstream's peer rooms add to New group chat ahead of this fork's own paths: the hosted
 *  room for a peer plan, or, before a Desktop room spanning machines, one fresh look at whether the
 *  gateway here can now host it (then the dialog reads its plan again and this Create stops).
 *  Undefined when the fork's own paths go on; the room made, or null for a room the window left
 *  behind, when the create was handled here. */
export async function hostedPeerStep({
  draft,
  engine,
  refresh,
  route
}: HostedPeerStep): Promise<HostedPeerRoom | null | undefined> {
  if (!route) {
    return undefined
  }

  if (engine === 'gateway-peer') {
    return createHostedPeerRoom({ ...draft, route })
  }

  if (refresh && (await hostedPeerRoomNowPossible(route, draft.selection))) {
    draft.onStalePlan()
    throw new Error(draft.labels.driverUnavailable)
  }

  return undefined
}

/** What New group chat shows for a selection, read off upstream's `plan` and this fork's engine. */
export function groupCreateView(
  plan: GroupCreationPlan,
  engine: GroupCreateEngine,
  selection: RosterRow[],
  connectionId: null | string,
  snapshot: unknown
) {
  const spans = groupSpansConnections(selection, connectionId)

  return {
    /** The room keeps its members on its gateway rather than in each bot's profile. */
    hosted: engine === 'gateway' || engine === 'gateway-peer',
    /** Why a lender cannot host its bot yet: shown only where that is why the room is a Desktop room. */
    noteReason: peerRoomsApply(selection, connectionId, snapshot) ? plan.reason : undefined,
    /** A peer plan is missing something Retry may find (a lender could not be read, a computer is
     *  not connected or changed installation), or the gateway here could not be read while the
     *  selection spans machines. */
    retry: engine === 'unavailable' || (spans && plan.reason === 'owner_unavailable'),
    spans,
    /** Create waits while a peer plan is still being read, or a lender could not be read. */
    waits: engine === 'checking' || engine === 'unavailable'
  }
}
