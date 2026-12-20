/**
 * A group chat's discussion caps: how many rounds, how many member messages,
 * and how long (in minutes; 0 = unlimited) one member turn may run before the
 * drive stops at its cap. New group chat and Group settings set them per room;
 * a room without its own caps runs under the defaults below.
 *
 * A Desktop room keeps its own caps on its record (`maxRounds` /
 * `maxMessages` / `turnTimeoutMinutes`, undefined at the default) and the round
 * and turn drivers read them live (`group-rounds.ts`, `group-turns.ts`), so an
 * edit reaches a running drive at its next member turn or poll. A gateway-hosted
 * room keeps them in the gateway's room settings (`max_rounds` / `max_messages` /
 * `turn_timeout_minutes`, null = the owner's `hosted_rooms.discussion` or gateway
 * timeout) and its driver reports the caps in force (`driver_status`).
 *
 * Import-free of the room store, like `group-handle-sync.ts`, so the mirror
 * projection and both merges in `group-chat.ts` use it without a cycle. The
 * projection always names the caps (null at the default): a reset on one
 * Desktop must reach the others, and a mirror written by an older build lacks
 * the keys, which the merges read as "nothing to adopt".
 */

import type { GroupChat } from './types'

/** The caps every room ran under before rooms had their own. */
export const GROUP_CHAT_MAX_ROUNDS = 3
export const GROUP_CHAT_MAX_MESSAGES = 10
/** Default per-turn timeout in minutes (matches gateway's 1800 s default); 0 = unlimited. */
export const GROUP_CHAT_TURN_TIMEOUT_MINUTES = 30

export interface GroupLimits {
  maxMessages: number
  maxRounds: number
  /** Per-turn timeout in minutes (0 = unlimited). Absent on older gateways without `room_turn_timeout`. */
  turnTimeoutMinutes?: number
}

export type GroupLimitKey = keyof GroupLimits

export const GROUP_LIMIT_DEFAULTS: Readonly<Required<GroupLimits>> = {
  maxMessages: GROUP_CHAT_MAX_MESSAGES,
  maxRounds: GROUP_CHAT_MAX_ROUNDS,
  turnTimeoutMinutes: GROUP_CHAT_TURN_TIMEOUT_MINUTES
}

/** The smallest cap a room may choose for rounds/messages; there is no hardcoded upper ceiling. */
export const GROUP_LIMIT_MIN = 1
/** The smallest per-turn timeout in minutes (0 = unlimited). */
export const GROUP_TURN_TIMEOUT_MIN = 0

export const GROUP_LIMIT_KEYS: readonly GroupLimitKey[] = ['maxRounds', 'maxMessages', 'turnTimeoutMinutes']

export const GROUP_LIMIT_MINS: Readonly<Record<GroupLimitKey, number>> = {
  maxMessages: GROUP_LIMIT_MIN,
  maxRounds: GROUP_LIMIT_MIN,
  turnTimeoutMinutes: GROUP_TURN_TIMEOUT_MIN
}

/** The gateway's room-settings names. */
export interface GroupLimitsWire {
  max_messages?: null | number
  max_rounds?: null | number
  turn_timeout_minutes?: null | number
}

const WIRE_KEY = {
  maxMessages: 'max_messages',
  maxRounds: 'max_rounds',
  turnTimeoutMinutes: 'turn_timeout_minutes'
} as const

type GroupLimitFields = Pick<GroupChat, 'maxMessages' | 'maxRounds' | 'turnTimeoutMinutes'>

/** Mirror rows carry a cap as a number, or null at the default. */
export type ProjectedGroupLimits = Partial<Record<GroupLimitKey, null | number>>

const hasOwn = (value: object | null | undefined, key: string) =>
  Boolean(value) && Object.prototype.hasOwnProperty.call(value, key)

/** A room's own cap as stored: a whole number at least `min`, else undefined (the default). */
export function durableGroupLimit(value: unknown, min = GROUP_LIMIT_MIN): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min ? value : undefined
}

function durableGroupLimitForKey(key: GroupLimitKey, value: unknown): number | undefined {
  return durableGroupLimit(value, GROUP_LIMIT_MINS[key])
}

/** A room's own caps for its durable record, all keys named like the record's other fields
 *  (`durableGroupWorkspaceFields`): a valid cap away from its default, else undefined. */
export function durableGroupLimitFields(
  room: null | ProjectedGroupLimits | undefined
): Record<GroupLimitKey, number | undefined> {
  const own = (key: GroupLimitKey) => {
    const value = durableGroupLimitForKey(key, room?.[key])

    return value === GROUP_LIMIT_DEFAULTS[key] ? undefined : value
  }

  return {
    maxMessages: own('maxMessages'),
    maxRounds: own('maxRounds'),
    turnTimeoutMinutes: own('turnTimeoutMinutes')
  }
}

/** The caps a Desktop room's drive runs under. */
export function groupChatLimits(room: GroupLimitFields | null | undefined): Required<GroupLimits> {
  const own = durableGroupLimitFields(room)

  return {
    maxMessages: own.maxMessages ?? GROUP_LIMIT_DEFAULTS.maxMessages,
    maxRounds: own.maxRounds ?? GROUP_LIMIT_DEFAULTS.maxRounds,
    turnTimeoutMinutes: own.turnTimeoutMinutes ?? GROUP_LIMIT_DEFAULTS.turnTimeoutMinutes
  }
}

/** What Group settings offers to edit: a Desktop room's caps; a hosted room's as its gateway enforces
 *  them, undefined where that gateway cannot keep a room's own (`hosted.limits` absent). */
export function editableGroupLimits(
  room: (GroupLimitFields & Pick<GroupChat, 'canonical' | 'hosted'>) | null | undefined
): GroupLimits | undefined {
  return room?.canonical ? room.hosted?.limits : groupChatLimits(room)
}

/** Set the given caps on a room record in place; a cap back at its default clears the room's own. */
export function assignGroupLimits(room: GroupLimitFields, limits: Partial<GroupLimits>): void {
  for (const key of GROUP_LIMIT_KEYS) {
    if (!hasOwn(limits, key)) {
      continue
    }

    const value = durableGroupLimitForKey(key, limits[key])

    if (value === undefined || value === GROUP_LIMIT_DEFAULTS[key]) {
      delete room[key]
    } else {
      room[key] = value
    }
  }
}

/** The compact mirror's view of a room's caps. */
export function groupLimitsProjection(
  room: null | ProjectedGroupLimits | undefined
): Record<GroupLimitKey, null | number> {
  const own = durableGroupLimitFields(room)

  return {
    maxMessages: own.maxMessages ?? null,
    maxRounds: own.maxRounds ?? null,
    turnTimeoutMinutes: own.turnTimeoutMinutes ?? null
  }
}

/** The publish merge's pick: the higher revision's caps, a tie preferring the local writer's when it
 *  names them; nothing when neither side does (both written by older builds). */
export function pickGroupLimitsProjection(
  local: null | ProjectedGroupLimits | undefined,
  remote: null | ProjectedGroupLimits | undefined,
  localRevision: number,
  remoteRevision: number
): Partial<Record<GroupLimitKey, null | number>> {
  const tie = hasOwn(local, 'maxRounds') ? local : remote
  const winner = localRevision > remoteRevision ? local : remoteRevision > localRevision ? remote : tie

  if (!hasOwn(winner, 'maxRounds')) {
    return {}
  }

  const picked = groupLimitsProjection(winner)
  // An older build's mirror names maxRounds/maxMessages without turnTimeoutMinutes; preserve the
  // other side's turnTimeoutMinutes rather than silently clearing it.
  const other = winner === local ? remote : local

  if (!hasOwn(winner, 'turnTimeoutMinutes') && hasOwn(other, 'turnTimeoutMinutes')) {
    picked.turnTimeoutMinutes = durableGroupLimitFields(other).turnTimeoutMinutes ?? null
  }

  return picked
}

/** Fold a mirrored room's caps into the local record under the same `adoptRemote` verdict the picture
 *  and the folders use. All caps are named (undefined at the default), so spreading the result over
 *  the record clears a cap another Desktop reset. */
export function mergeGroupLimitsFields(
  existing: GroupLimitFields | null | undefined,
  projected: null | ProjectedGroupLimits | undefined,
  { adoptRemote }: { adoptRemote: boolean }
): Record<GroupLimitKey, number | undefined> {
  const base = durableGroupLimitFields(adoptRemote && hasOwn(projected, 'maxRounds') ? projected : existing)

  if (adoptRemote && hasOwn(projected, 'maxRounds') && !hasOwn(projected, 'turnTimeoutMinutes')) {
    base.turnTimeoutMinutes = durableGroupLimitFields(existing).turnTimeoutMinutes
  }

  return base
}

function wirePatch(read: (key: GroupLimitKey) => unknown): GroupLimitsWire {
  const patch: GroupLimitsWire = {}

  for (const key of GROUP_LIMIT_KEYS) {
    const value = durableGroupLimitForKey(key, read(key))

    if (value !== undefined) {
      patch[WIRE_KEY[key]] = value
    }
  }

  return patch
}

/** The room-settings patch for these caps (a gateway-hosted room); nothing for no caps. */
export function groupLimitsWirePatch(limits: Partial<GroupLimits> | undefined): GroupLimitsWire {
  return wirePatch(key => limits?.[key])
}

/** The valid caps a room-settings shape names (null and invalid values left out). */
export function wireGroupLimits(settings: GroupLimitsWire | null | undefined): GroupLimitsWire {
  return wirePatch(key => settings?.[WIRE_KEY[key]])
}

/** A hosted room's caps in force: its driver's answer, else the room's own setting, else the default.
 *  `turnTimeoutMinutes` is included only when the gateway advertises `room_turn_timeout` or reports
 *  `turn_timeout_minutes` in its driver status or room settings. */
export function hostedGroupLimits(
  driver: GroupLimitsWire | null | undefined,
  settings: GroupLimitsWire | null | undefined,
  options: { includeTurnTimeout?: boolean } = {}
): GroupLimits {
  const pick = (key: 'maxMessages' | 'maxRounds') =>
    durableGroupLimitForKey(key, driver?.[WIRE_KEY[key]]) ??
    durableGroupLimitForKey(key, settings?.[WIRE_KEY[key]]) ??
    GROUP_LIMIT_DEFAULTS[key]

  const hasTurnTimeout =
    options.includeTurnTimeout === true ||
    driver?.turn_timeout_minutes !== undefined ||
    settings?.turn_timeout_minutes !== undefined

  const turnTimeoutMinutes = hasTurnTimeout
    ? (durableGroupLimitForKey('turnTimeoutMinutes', driver?.turn_timeout_minutes) ??
      durableGroupLimitForKey('turnTimeoutMinutes', settings?.turn_timeout_minutes) ??
      GROUP_LIMIT_DEFAULTS.turnTimeoutMinutes)
    : undefined

  return {
    maxMessages: pick('maxMessages'),
    maxRounds: pick('maxRounds'),
    ...(turnTimeoutMinutes !== undefined ? { turnTimeoutMinutes } : {})
  }
}

/** A field's text read as a cap: rounded to a whole number of at least `min`; blank or unreadable text is no cap. */
export function parseGroupLimit(text: string, min = GROUP_LIMIT_MIN): number | undefined {
  const trimmed = String(text).trim()

  if (!trimmed) {
    return undefined
  }

  const value = Number(trimmed)

  if (!Number.isFinite(value)) {
    return undefined
  }

  const clamped = Math.max(min, Math.round(value))

  return Number.isSafeInteger(clamped) ? clamped : undefined
}

/** The caps a draft changed from where it started (field text by cap), each rounded to at least its min;
 *  a field left as it was, emptied or unreadable changes nothing. */
export function changedGroupLimits(
  initial: Readonly<GroupLimits>,
  text: Readonly<Partial<Record<GroupLimitKey, string>>>
): Partial<GroupLimits> {
  const changed: Partial<GroupLimits> = {}

  for (const key of GROUP_LIMIT_KEYS) {
    const start = initial[key]
    const raw = text[key]

    if (start === undefined || raw === undefined) {
      continue
    }

    const value = raw.trim() === String(start) ? undefined : parseGroupLimit(raw, GROUP_LIMIT_MINS[key])

    if (value !== undefined && value !== start) {
      changed[key] = value
    }
  }

  return changed
}
