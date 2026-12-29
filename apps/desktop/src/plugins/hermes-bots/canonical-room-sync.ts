/**
 * Keeps a canonical room's projection (`canonical-room-model.ts`) in the room
 * store: `groups.state` (with the room's purpose, notes, routing and Continue
 * budget) + `groups.log` (incremental), plus this fork's
 * `groups.settings.get` / `groups.member_sessions` / `groups.live` when the
 * gateway advertises them. While a window shows the room it also watches it
 * (`groups.watch`), so its members' activity frames arrive as `room.activity`
 * events and feed the live trace, the usage chips and the working line
 * (`canonical-room-live.ts`); a 2 s poll covers the durable log the way
 * upstream's skeleton view did. A member reply whose activity this window did
 * not record asks for it once on screen (`requestCanonicalReplyActivity`).
 * Each poll also hands the members' background delegations to the store their
 * replies' delegation cards read (`canonical-room-delegations.ts`).
 * Discovery registers every room the gateway lists so canonical rooms get roster
 * rows like Desktop rooms.
 */

import { host } from '@hermes/plugin-sdk'
import { useEffect } from 'react'

import { $canonicalGroupBindings, registerCanonicalGroup } from './canonical-group-registry'
import {
  type CanonicalGroupBinding,
  canonicalGroupProfileRoute,
  canonicalGroupRequest,
  type CanonicalGroupRoute,
  type CanonicalRoom,
  type CanonicalRoomContext,
  discoverCanonicalGroups
} from './canonical-groups'
import { forgetCanonicalReplyActivity, rebuildCanonicalReplyActivity } from './canonical-reply-activity'
import { noteCanonicalMemberDelegations } from './canonical-room-delegations'
import {
  canonicalLiveTurn,
  canonicalTurnTraces,
  handleRoomActivity,
  noteCanonicalMemberReply,
  type RoomActivityFrame,
  stopCanonicalRoomLive
} from './canonical-room-live'
import {
  CANONICAL_USAGE_THREAD,
  canonicalActivityFromEvent,
  type CanonicalLiveTurn,
  type CanonicalMemberSession,
  type CanonicalRoomEvent,
  canonicalRoomMembers,
  type CanonicalRoomSettings,
  projectCanonicalRoom
} from './canonical-room-model'
import { canonicalRoomNotices } from './canonical-room-notices'
import { canonicalRoomPrefs, forgetCanonicalRoomPrefs, loadCanonicalRoomPrefs } from './canonical-room-prefs'
import { dropCanonicalPrompts, mirrorCanonicalPendingActions } from './canonical-room-prompts'
import { recordGroupActivity } from './group-activity'
import { $groupChats, type GroupChatRoom, updateGroupChat } from './group-chat'
import { noteGroupSessionRuntime } from './group-context-usage'
import { type GroupLimits, type GroupLimitsWire, hostedGroupLimits } from './group-limits'
import { retainRouteSocket } from './route-lease'
import type { GroupMessage } from './types'

export const CANONICAL_POLL_MS = 2000
export const CANONICAL_BACKSTOP_MS = 15_000
const EVENTS_RETAINED = 600
const EARLY_ACTIVITY_LIMIT = 128

/** `groups.state.driver_status` fields the room view reads beyond whether it works. */
interface DriverStatus extends GroupLimitsWire {
  max_continues?: unknown
  pending_actions?: unknown[]
  routing_modes?: unknown
  working?: boolean
}

interface RoomSyncState {
  activitySeq: number
  binding: CanonicalGroupBinding
  /** Whether this room's gateway pushes `groups.changed` events (lets the poll relax to a 15 s backstop). */
  changeEvents: boolean
  /** `groups.state.context`: purpose, notes and routing. */
  context: CanonicalRoomContext | null
  /** `room.activity` frames heard before `room` loaded on a cold open, drained once `groups.state` lands. */
  earlyActivity: RoomActivityFrame[]
  events: CanonicalRoomEvent[]
  latestSeq: number
  leasingRoute: boolean
  live: CanonicalLiveTurn | null
  /** The caps in force (`HostedRoomState.limits`), from the driver and the room's settings. */
  limits?: GroupLimits
  /** `driver_status`'s caps; null when the gateway sent no driver status. */
  driverLimits: GroupLimitsWire | null
  maxContinues?: number
  pending: Map<string, GroupMessage>
  releaseRoute: (() => void) | null
  room: CanonicalRoom | null
  routingModes: string[]
  sessions: CanonicalMemberSession[] | null
  settings: CanonicalRoomSettings | null
  syncing: null | Promise<void>
  timer: null | ReturnType<typeof setTimeout>
  /** Open room views (mounted tabs, visible or hot-hidden): own the `groups.watch` + live trace lifetime. */
  viewers: number
  /** Currently visible room views: own the periodic poll loop. */
  visibleViewers: number
  watchDesired: boolean
  watchInFlight: boolean
  watching: boolean
  working: boolean
}

const rooms = new Map<string, RoomSyncState>()
const featureCache = new Map<string, { connectionId: string; features: Promise<Set<string>> }>()
let activityTap: (() => void) | null = null
let changeTap: (() => void) | null = null
let readyTap: (() => void) | null = null
let socketTap: (() => void) | null = null

function routeKey(route: CanonicalGroupRoute): string {
  return `${route.connectionId}::${route.profile}`
}

// `host.state.gateway` is the foreground connection's socket: it says nothing about a room on
// another connection. A host double without socket state reads as one socket that stays open.
const onForeground = (connectionId: string) => (host.state?.connectionId?.get() ?? connectionId) === connectionId

/** An update restarts the gateway, so a reopened socket may be a gateway with other features. As
 *  `useGroupMethods` does with the methods, each change of the foreground socket drops what the
 *  routes on its connection advertised; a route on another connection keeps its answer until a
 *  window starts showing one of its rooms (`startCanonicalRoomViewer`). */
function ensureSocketTap(): void {
  if (socketTap || !host.state?.gateway) {
    return
  }

  socketTap = host.state.gateway.listen(() => {
    for (const [key, entry] of featureCache) {
      if (onForeground(entry.connectionId)) {
        featureCache.delete(key)
      }
    }
  })
}

/** What the room's gateway advertises in `groups.capabilities.features`: one read per route, again
 *  for a route on the foreground connection each time its socket opens, and for one on another
 *  connection each time a window starts showing one of its rooms. */
export function canonicalRouteFeatures(route: CanonicalGroupRoute): Promise<Set<string>> {
  ensureSocketTap()
  const key = routeKey(route)
  const cached = featureCache.get(key)

  if (cached) {
    return cached.features
  }

  const features: Promise<Set<string>> = canonicalGroupRequest<{ features?: unknown }>(route, 'groups.capabilities')
    .then(answer => new Set(Array.isArray(answer?.features) ? answer.features.map(String) : []))
    .catch(error => {
      // A read from before the socket changed that fails late never drops the current opening's read.
      if (featureCache.get(key)?.features === features) {
        featureCache.delete(key)
      }

      throw error
    })

  featureCache.set(key, { connectionId: route.connectionId, features })

  return features
}

export function forgetCanonicalRouteFeatures(route?: CanonicalGroupRoute): void {
  if (route) {
    featureCache.delete(routeKey(route))
  } else {
    featureCache.clear()
  }
}

function ensure(key: string, binding: CanonicalGroupBinding): RoomSyncState {
  let state = rooms.get(key)

  if (!state) {
    state = {
      activitySeq: 0,
      binding,
      changeEvents: false,
      context: null,
      driverLimits: null,
      earlyActivity: [],
      events: [],
      latestSeq: 0,
      leasingRoute: false,
      live: null,
      pending: new Map(),
      releaseRoute: null,
      room: null,
      routingModes: [],
      sessions: null,
      settings: null,
      syncing: null,
      timer: null,
      viewers: 0,
      visibleViewers: 0,
      watchDesired: false,
      watchInFlight: false,
      watching: false,
      working: false
    }
    rooms.set(key, state)
  }

  return state
}

export function canonicalBindingFor(group: string): CanonicalGroupBinding | undefined {
  return $canonicalGroupBindings.get()[group]
}

/** A room projected for the first time this window starts from the row preferences stored for it. */
function seededPrevious(key: string): GroupChatRoom | null {
  const stored = canonicalRoomPrefs(key)

  return stored ? { epoch: 0, log: [], running: false, watermarks: {}, ...stored } : null
}

/** Publish the projection from what this module holds for `key`. */
export function publishCanonicalRoom(key: string): void {
  const state = rooms.get(key)

  if (!state?.room) {
    return
  }

  const previous = $groupChats.get()[key] || seededPrevious(key)
  const liveFromFrames = canonicalLiveTurn(key)

  const live =
    state.live ||
    (liveFromFrames
      ? {
          member_id: liveFromFrames.member.name,
          status: 'running',
          task_id: '',
          thread_id: liveFromFrames.thread,
          turn_id: ''
        }
      : null)

  const projection = projectCanonicalRoom({
    binding: state.binding,
    events: state.events,
    hosted: {
      context: state.context,
      limits: state.limits,
      maxContinues: state.maxContinues,
      notices: canonicalRoomNotices(state.events, state.maxContinues),
      routingModes: state.routingModes
    },
    live,
    pending: [...state.pending.values()],
    previous,
    room: state.room,
    sessions: state.sessions,
    settings: state.settings,
    traces: canonicalTurnTraces(key),
    working: state.working
  })

  updateGroupChat(key, () => projection, { sync: false })

  // Usage rows resolve by runtime id: index each member's hidden session (and logical root
  // after compression, which live usage frames carry) once it is known.
  for (const session of state.sessions || []) {
    const member = projection.members?.find(m => m.name === session.member_id)

    if (!member) {
      continue
    }

    if (session.session_id) {
      noteGroupSessionRuntime(key, CANONICAL_USAGE_THREAD, member, session.session_id)
    }

    if (session.root_id && session.root_id !== session.session_id) {
      noteGroupSessionRuntime(key, CANONICAL_USAGE_THREAD, member, session.root_id)
    }
  }
}

/** A member reply of `key` with no activity in memory is on screen: rebuild its activity from the
 *  member's room session (`canonical-reply-activity.ts`) and republish the room when any arrived. */
/** Seed a freshly created canonical room's projection into `$groupChats[key]` immediately without
 *  extra RPCs, so `setGroupChatImage(key, image)` and callers reading `$groupChats.get()[key]`
 *  see `canonical: binding` right away. */
export function seedCreatedCanonicalRoom(key: string, binding: CanonicalGroupBinding, room: CanonicalRoom): void {
  const state = ensure(key, binding)
  state.room = room
  publishCanonicalRoom(key)
}

export function requestCanonicalReplyActivity(key: string, entryId: string): void {
  const state = rooms.get(key)

  if (!state?.room) {
    return
  }

  const sources = { binding: state.binding, events: state.events, sessions: state.sessions }

  void rebuildCanonicalReplyActivity(key, sources, entryId).then(added => {
    if (added) {
      publishCanonicalRoom(key)
    }
  })
}

export function notePendingCanonicalSend(key: string, entry: GroupMessage): void {
  const state = rooms.get(key)

  if (state && entry.id) {
    state.pending.set(String(entry.id), entry)
    publishCanonicalRoom(key)
  }
}

/** The gateway named the durable event of a pending send: key the optimistic entry by it, so the
 *  echo retires it (`hosted_rooms.user_event_id` derives the stored id from the client's). */
export function rekeyPendingCanonicalSend(key: string, from: string, to: string): void {
  const state = rooms.get(key)
  const entry = state?.pending.get(from)

  if (!state || !entry || from === to) {
    return
  }

  state.pending.delete(from)
  state.pending.set(to, { ...entry, id: to })
  publishCanonicalRoom(key)
}

export function dropPendingCanonicalSend(key: string, id: string): void {
  const state = rooms.get(key)

  if (state?.pending.delete(id)) {
    publishCanonicalRoom(key)
  }
}

async function readLog(state: RoomSyncState, since: number): Promise<CanonicalRoomEvent[]> {
  const events: CanonicalRoomEvent[] = []
  let cursor = since

  for (;;) {
    const page = await canonicalGroupRequest<{ events: CanonicalRoomEvent[]; has_more?: boolean }>(
      state.binding,
      'groups.log',
      { limit: 100, room_id: state.binding.roomId, since_seq: cursor }
    )

    const fresh = (page.events || []).filter(event => Number(event?.seq) > cursor)
    events.push(...fresh)

    if (!page.has_more || !fresh.length) {
      break
    }

    cursor = Number(fresh[fresh.length - 1].seq)
  }

  return events
}

function recordNewActivity(key: string, state: RoomSyncState, fresh: CanonicalRoomEvent[]): void {
  if (!state.room) {
    return
  }

  const members = canonicalRoomMembers(state.room, state.binding)

  for (const event of fresh) {
    if (Number(event.seq) <= state.activitySeq) {
      continue
    }

    if (event.kind === 'message.member') {
      const payload = event.payload || {}
      const member = members.find(m => m.name === String(payload.member_id || ''))

      if (member) {
        noteCanonicalMemberReply(key, member, typeof payload.turn_id === 'string' ? payload.turn_id : null)
      }
    }

    const activity = canonicalActivityFromEvent(event, members)

    if (activity) {
      recordGroupActivity(key, activity)
    }
  }

  state.activitySeq = Math.max(state.activitySeq, ...fresh.map(event => Number(event.seq) || 0))
}

/** The room-level answers of `groups.state`. A stopped driver sends no driver status, so no Continue. */
function noteRoomState(
  state: RoomSyncState,
  snapshot: { context?: CanonicalRoomContext | null; driver_status?: DriverStatus }
): void {
  const driver = snapshot.driver_status
  state.context = snapshot.context ?? null
  state.driverLimits = driver
    ? {
        max_messages: driver.max_messages,
        max_rounds: driver.max_rounds,
        ...(driver.turn_timeout_minutes !== undefined ? { turn_timeout_minutes: driver.turn_timeout_minutes } : {})
      }
    : null
  state.maxContinues = typeof driver?.max_continues === 'number' ? driver.max_continues : undefined
  state.routingModes = Array.isArray(driver?.routing_modes) ? driver.routing_modes.map(String) : []
  state.working = Boolean(driver?.working)
}

async function syncOnce(key: string, state: RoomSyncState, full: boolean): Promise<void> {
  const { binding } = state
  const features = await canonicalRouteFeatures(binding).catch(() => new Set<string>())

  const snapshot = await canonicalGroupRequest<{
    change_events?: boolean
    context?: CanonicalRoomContext | null
    driver_status?: DriverStatus
    room: CanonicalRoom
  }>(binding, 'groups.state', { room_id: binding.roomId })

  state.changeEvents = snapshot.change_events === true

  const since = full ? 0 : state.latestSeq
  const fresh = await readLog(state, since)
  state.room = snapshot.room
  noteRoomState(state, snapshot)
  mirrorCanonicalPendingActions(
    key,
    canonicalRoomMembers(snapshot.room, binding),
    snapshot.driver_status?.pending_actions
  )
  state.events = full ? fresh : [...state.events, ...fresh]

  if (state.events.length > EVENTS_RETAINED) {
    state.events = state.events.slice(state.events.length - EVENTS_RETAINED)
  }

  state.latestSeq = Math.max(state.latestSeq, ...fresh.map(event => Number(event.seq) || 0))

  for (const event of fresh) {
    if (event.event_id) {
      state.pending.delete(event.event_id)
    }
  }

  const params = { room_id: binding.roomId }

  const [settings, sessions, liveAnswer] = await Promise.all([
    features.has('room_settings')
      ? canonicalGroupRequest<{ settings: CanonicalRoomSettings }>(binding, 'groups.settings.get', params).then(
          a => a.settings
        )
      : Promise.resolve(state.settings),
    features.has('member_sessions')
      ? canonicalGroupRequest<{ sessions: CanonicalMemberSession[] }>(binding, 'groups.member_sessions', params).then(
          a => a.sessions
        )
      : Promise.resolve(state.sessions),
    features.has('room_live')
      ? canonicalGroupRequest<{ current: CanonicalLiveTurn | null; watching?: boolean }>(binding, 'groups.live', params)
      : Promise.resolve(null)
  ])

  state.settings = settings
  state.limits = features.has('room_limits')
    ? hostedGroupLimits(state.driverLimits, settings, {
        includeTurnTimeout: features.has('room_turn_timeout')
      })
    : undefined
  state.sessions = sessions
  state.live = liveAnswer ? liveAnswer.current : state.live
  noteCanonicalMemberDelegations(sessions)

  let sawEarlyComplete = false

  if (state.earlyActivity.length) {
    const buffered = state.earlyActivity.splice(0)
    const members = canonicalRoomMembers(snapshot.room, binding)

    for (const frame of buffered) {
      handleRoomActivity(key, members, frame, {
        onTurnComplete: () => {
          sawEarlyComplete = true
        }
      })
    }
  }

  // The activity list must see a room record: publish, then record what the new events say.
  publishCanonicalRoom(key)
  recordNewActivity(key, state, fresh)

  if (liveAnswer?.watching === false && state.watchDesired && !state.watchInFlight) {
    state.watching = false
    void reconcileWatch(state).catch(() => undefined)
  }

  if (sawEarlyComplete) {
    void syncCanonicalRoom(key, binding).catch(() => undefined)
  }
}

/** Refresh one room; concurrent callers share the in-flight read. */
export function syncCanonicalRoom(
  key: string,
  binding: CanonicalGroupBinding,
  options: { full?: boolean } = {}
): Promise<void> {
  const state = ensure(key, binding)

  if (!state.syncing) {
    state.syncing = syncOnce(key, state, Boolean(options.full) || state.room === null).finally(() => {
      state.syncing = null
    })
  }

  return state.syncing
}

function onRoomActivity(frame: { connectionId?: string; payload?: unknown }): void {
  const payload = frame?.payload as RoomActivityFrame | undefined

  if (!payload || typeof payload !== 'object' || !payload.room_id) {
    return
  }

  for (const [key, state] of rooms) {
    if (state.binding.roomId !== payload.room_id) {
      continue
    }

    if (frame?.connectionId && frame.connectionId !== state.binding.connectionId) {
      continue
    }

    if (!state.room) {
      if (state.viewers > 0 && state.earlyActivity.length < EARLY_ACTIVITY_LIMIT) {
        state.earlyActivity.push(payload)
      }

      continue
    }

    const members = canonicalRoomMembers(state.room, state.binding)
    handleRoomActivity(key, members, payload, {
      onTurnComplete: () => {
        publishCanonicalRoom(key)
        void syncCanonicalRoom(key, state.binding).catch(() => undefined)
      },
      onTurnStarted: () => publishCanonicalRoom(key)
    })
  }
}

function onGroupsChanged(event: { connectionId?: string; payload?: unknown }): void {
  const payload = event?.payload as { room_ids?: unknown } | undefined
  const roomIds = Array.isArray(payload?.room_ids) ? payload.room_ids.map(String) : null

  for (const [key, state] of rooms) {
    if (state.visibleViewers <= 0) {
      continue
    }

    if (event?.connectionId && event.connectionId !== state.binding.connectionId) {
      continue
    }

    if (roomIds && roomIds.length > 0 && !roomIds.includes(state.binding.roomId)) {
      continue
    }

    void syncCanonicalRoom(key, state.binding).catch(() => undefined)
  }
}

function onGatewayReady(event: { connectionId?: string }): void {
  for (const [key, state] of rooms) {
    if (state.viewers <= 0) {
      continue
    }

    if (event?.connectionId && event.connectionId !== state.binding.connectionId) {
      continue
    }

    ensureRouteLease(state)

    // On a secondary route without a socket lease, every request redials and fires gateway.ready:
    // re-arming there would loop. Once leased (or on the foreground socket), ready means a real reconnect.
    if (!onForeground(state.binding.connectionId) && !state.releaseRoute) {
      continue
    }

    state.watching = false
    void reconcileWatch(state).catch(() => undefined)

    if (state.visibleViewers > 0) {
      void syncCanonicalRoom(key, state.binding).catch(() => undefined)
    }
  }
}

function ensureActivityTap(): void {
  if (typeof host.onEvent !== 'function') {
    return
  }

  if (!activityTap) {
    try {
      activityTap = host.onEvent('room.activity', onRoomActivity)
    } catch {
      activityTap = null
    }
  }

  if (!changeTap) {
    try {
      changeTap = host.onEvent('groups.changed', onGroupsChanged)
    } catch {
      changeTap = null
    }
  }

  if (!readyTap) {
    try {
      readyTap = host.onEvent('gateway.ready', onGatewayReady)
    } catch {
      readyTap = null
    }
  }
}

function ensureRouteLease(state: RoomSyncState): void {
  if (state.releaseRoute || state.leasingRoute || state.viewers <= 0) {
    return
  }

  state.leasingRoute = true
  void retainRouteSocket(canonicalGroupProfileRoute(state.binding)).then(release => {
    state.leasingRoute = false

    if (state.viewers <= 0) {
      release?.()
    } else {
      state.releaseRoute = release
    }
  })
}

function releaseRouteLease(state: RoomSyncState): void {
  const release = state.releaseRoute
  state.releaseRoute = null
  release?.()
}

/** Reconcile the gateway's `groups.watch` state with `state.watchDesired`, one RPC at a time so an
 *  earlier `on: false` can never overtake a newer `on: true`. */
async function reconcileWatch(state: RoomSyncState): Promise<void> {
  if (state.watchInFlight) {
    return
  }

  state.watchInFlight = true

  try {
    while (state.watching !== state.watchDesired) {
      const target = state.watchDesired
      const features = await canonicalRouteFeatures(state.binding).catch(() => new Set<string>())

      if (!features.has('activity_watch')) {
        return
      }

      if (state.watchDesired !== target) {
        continue
      }

      await canonicalGroupRequest(state.binding, 'groups.watch', { on: target, room_id: state.binding.roomId })
      state.watching = target
    }
  } finally {
    state.watchInFlight = false
  }
}

/** Keep a mounted room tab watching `room.activity` (including while hidden behind another tab so
 *  in-flight thinking and tool runs survive tab switches). Unmounts drop the watch and live traces. */
export function startCanonicalRoomWatch(key: string, binding: CanonicalGroupBinding): () => void {
  const state = ensure(key, binding)
  state.viewers += 1

  if (state.viewers === 1) {
    ensureActivityTap()

    if (!onForeground(state.binding.connectionId)) {
      forgetCanonicalRouteFeatures(state.binding)
    }

    ensureRouteLease(state)
    state.watchDesired = true
    void reconcileWatch(state).catch(() => undefined)
  }

  return () => {
    state.viewers = Math.max(0, state.viewers - 1)

    if (state.viewers === 0) {
      state.watchDesired = false
      state.earlyActivity.length = 0
      void reconcileWatch(state)
        .catch(() => undefined)
        .finally(() => {
          if (state.viewers === 0) {
            releaseRouteLease(state)
          }
        })
      stopCanonicalRoomLive(key)
    }
  }
}

/** Poll `groups.state` / `groups.log` / `groups.live` while a room tab is visible on screen; hiding
 *  the tab pauses the poll timer without dropping the room's live activity watch. */
export function startCanonicalRoomPolling(key: string, binding: CanonicalGroupBinding): () => void {
  const state = ensure(key, binding)
  state.visibleViewers += 1

  if (state.visibleViewers === 1) {
    ensureActivityTap()

    if (state.watchDesired && !state.watching) {
      void reconcileWatch(state).catch(() => undefined)
    }

    const poll = async () => {
      await syncCanonicalRoom(key, binding).catch(() => undefined)

      if (state.visibleViewers > 0) {
        state.timer = setTimeout(() => void poll(), state.changeEvents ? CANONICAL_BACKSTOP_MS : CANONICAL_POLL_MS)
      }
    }

    void poll()
  }

  return () => {
    state.visibleViewers = Math.max(0, state.visibleViewers - 1)

    if (state.visibleViewers === 0 && state.timer) {
      clearTimeout(state.timer)
      state.timer = null
    }
  }
}

/** A window is showing the room: watch it and poll its log; returns the stop. Nothing here sees
 *  another connection's gateway restart, so a room there reads what its gateway advertises again
 *  each time a window starts showing it, as upstream keeps such a room's methods until it reopens. */
export function startCanonicalRoomViewer(key: string, binding: CanonicalGroupBinding): () => void {
  const stopWatch = startCanonicalRoomWatch(key, binding)
  const stopPoll = startCanonicalRoomPolling(key, binding)

  return () => {
    stopPoll()
    stopWatch()
  }
}

/** The room view's hook: no-op for a Desktop room (no binding). Watch and live traces follow the
 *  mounted tab lifetime so switching to another tab and back never drops in-flight thinking or tool
 *  execution; periodic polling runs only while the tab is visible. */
export function useCanonicalRoomSync(
  group: string,
  binding: CanonicalGroupBinding | undefined,
  visible: boolean
): void {
  const roomId = binding?.roomId

  useEffect(() => {
    if (!binding || !roomId) {
      return undefined
    }

    return startCanonicalRoomWatch(group, binding)
    // The binding is frozen per room id; re-subscribing on every object identity would churn the watch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, roomId])

  useEffect(() => {
    if (!binding || !roomId || !visible) {
      return undefined
    }

    return startCanonicalRoomPolling(group, binding)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, roomId, visible])
}

/** The window's active connection + profile as a room route; throws without one. Upstream dropped
 *  this helper from `canonical-groups.ts` with its CanonicalGroupList; this fork's discovery,
 *  creation and Host-on-gateway still dial the window's active route. */
export function captureCanonicalGroupRoute(): CanonicalGroupRoute {
  const connectionId = host.state.connectionId.get()
  const profile = host.state.gatewayProfile.get()

  if (!connectionId?.trim() || !profile?.trim()) {
    throw new Error('Canonical groups require an explicit connection and profile')
  }

  return { connectionId, profile }
}

/** Register and project every room the route's gateway lists, so they appear in the roster. */
export async function discoverCanonicalRooms(route: CanonicalGroupRoute): Promise<string[]> {
  const { rooms: listed } = await discoverCanonicalGroups(route)
  const keys: string[] = []

  for (const room of listed) {
    const key = registerCanonicalGroup(route, room)
    keys.push(key)
    await syncCanonicalRoom(key, { ...route, roomId: room.room_id }).catch(() => undefined)
  }

  return keys
}

/** Discovery for the window's active connection + profile; silent without a route or on an older gateway. */
export async function discoverActiveCanonicalRooms(): Promise<void> {
  let route: CanonicalGroupRoute

  try {
    route = captureCanonicalGroupRoute()
  } catch {
    return
  }

  await discoverCanonicalRooms(route).catch(() => undefined)
}

/** Plugin activation: load the stored row preferences and apply them to rooms projected before they arrived. */
export function hydrateCanonicalRoomPrefs(value: unknown): void {
  for (const key of loadCanonicalRoomPrefs(value)) {
    const stored = canonicalRoomPrefs(key)

    if (!stored || !$groupChats.get()[key]?.canonical) {
      continue
    }

    updateGroupChat(
      key,
      room => ({
        ...room,
        image: room.image || stored.image || null,
        pinned: room.pinned ?? stored.pinned,
        rosterOrder: room.rosterOrder ?? stored.rosterOrder,
        sectionId: room.sectionId || stored.sectionId || null
      }),
      { sync: false }
    )
  }
}

/** Drop a room's projection and sync state (disband, or the gateway no longer lists it). */
export function forgetCanonicalRoom(key: string): void {
  const state = rooms.get(key)

  if (state?.timer) {
    clearTimeout(state.timer)
  }

  if (state) {
    state.viewers = 0
    state.visibleViewers = 0
    state.watchDesired = false
    state.earlyActivity.length = 0
    releaseRouteLease(state)
  }

  stopCanonicalRoomLive(key)
  forgetCanonicalReplyActivity(key)
  forgetCanonicalRoomPrefs(key)
  dropCanonicalPrompts(key)
  rooms.delete(key)
  const { [key]: _room, ...rest } = $groupChats.get()
  $groupChats.set(rest)
  const { [key]: _binding, ...bindings } = $canonicalGroupBindings.get()
  $canonicalGroupBindings.set(bindings)
}

export function _resetCanonicalRoomSyncForTests(): void {
  for (const key of [...rooms.keys()]) {
    forgetCanonicalRoom(key)
  }

  featureCache.clear()
  activityTap?.()
  activityTap = null
  changeTap?.()
  changeTap = null
  readyTap?.()
  readyTap = null
  socketTap?.()
  socketTap = null
}
