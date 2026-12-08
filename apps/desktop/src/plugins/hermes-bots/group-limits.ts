/**
 * A group chat's discussion caps: how many rounds, and how many member
 * messages, one user send may run before the drive stops at its cap (the
 * activity feed's "turn stopped at the round/message cap"). New group chat
 * and Group settings set them per room; a room without its own caps runs
 * under the defaults below.
 *
 * A Desktop room keeps its own caps on its record (`maxRounds` /
 * `maxMessages`, undefined at the default) and the round driver reads them at
 * every check (`group-rounds.ts`), so an edit reaches a running drive at its
 * next member turn or round. A gateway-hosted room keeps them in the gateway's
 * room settings (`max_rounds` / `max_messages`, null = the owner's
 * `hosted_rooms.discussion`) and its driver reports the caps in force
 * (`driver_status`). The ranges are the gateway's ceilings
 * (`gateway/hosted_room_settings.py`).
 *
 * Import-free of the room store, like `group-handle-sync.ts`, so the mirror
 * projection and both merges in `group-chat.ts` use it without a cycle. The
 * projection always names both caps (null at the default): a reset on one
 * Desktop must reach the others, and a mirror written by an older build lacks
 * the keys, which the merges read as "nothing to adopt".
 */

import type { GroupChat } from './types'

/** The caps every room ran under before rooms had their own. */
export const GROUP_CHAT_MAX_ROUNDS = 3
export const GROUP_CHAT_MAX_MESSAGES = 10

export interface GroupLimits {
  maxMessages: number
  maxRounds: number
}

export type GroupLimitKey = keyof GroupLimits

export const GROUP_LIMIT_DEFAULTS: Readonly<GroupLimits> = {
  maxMessages: GROUP_CHAT_MAX_MESSAGES,
  maxRounds: GROUP_CHAT_MAX_ROUNDS
}

/** What a room may choose; the gateway refuses anything outside it. */
export const GROUP_LIMIT_RANGE: Readonly<Record<GroupLimitKey, { max: number; min: number }>> = {
  maxMessages: { max: 60, min: 1 },
  maxRounds: { max: 10, min: 1 }
}

export const GROUP_LIMIT_KEYS: readonly GroupLimitKey[] = ['maxRounds', 'maxMessages']

/** The gateway's room-settings names. */
export interface GroupLimitsWire {
  max_messages?: null | number
  max_rounds?: null | number
}

const WIRE_KEY = { maxMessages: 'max_messages', maxRounds: 'max_rounds' } as const

type GroupLimitFields = Pick<GroupChat, 'maxMessages' | 'maxRounds'>

/** Mirror rows carry a cap as a number, or null at the default. */
type ProjectedGroupLimits = Partial<Record<GroupLimitKey, null | number>>

const hasOwn = (value: object | null | undefined, key: string) =>
  Boolean(value) && Object.prototype.hasOwnProperty.call(value, key)

/** A room's own cap as stored: a whole number inside its range, else undefined (the default). */
export function durableGroupLimit(value: unknown, key: GroupLimitKey): number | undefined {
  const { max, min } = GROUP_LIMIT_RANGE[key]

  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : undefined
}

/** A room's own caps for its durable record, both keys named like the record's other fields
 *  (`durableGroupWorkspaceFields`): a valid cap away from its default, else undefined. */
export function durableGroupLimitFields(
  room: null | ProjectedGroupLimits | undefined
): Record<GroupLimitKey, number | undefined> {
  const own = (key: GroupLimitKey) => {
    const value = durableGroupLimit(room?.[key], key)

    return value === GROUP_LIMIT_DEFAULTS[key] ? undefined : value
  }

  return { maxMessages: own('maxMessages'), maxRounds: own('maxRounds') }
}

/** The caps a Desktop room's drive runs under. */
export function groupChatLimits(room: GroupLimitFields | null | undefined): GroupLimits {
  const own = durableGroupLimitFields(room)

  return {
    maxMessages: own.maxMessages ?? GROUP_LIMIT_DEFAULTS.maxMessages,
    maxRounds: own.maxRounds ?? GROUP_LIMIT_DEFAULTS.maxRounds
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

    const value = durableGroupLimit(limits[key], key)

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

  return { maxMessages: own.maxMessages ?? null, maxRounds: own.maxRounds ?? null }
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

  return hasOwn(winner, 'maxRounds') ? groupLimitsProjection(winner) : {}
}

/** Fold a mirrored room's caps into the local record under the same `adoptRemote` verdict the picture
 *  and the folders use. Both caps are named (undefined at the default), so spreading the result over
 *  the record clears a cap another Desktop reset. */
export function mergeGroupLimitsFields(
  existing: GroupLimitFields | null | undefined,
  projected: null | ProjectedGroupLimits | undefined,
  { adoptRemote }: { adoptRemote: boolean }
): Record<GroupLimitKey, number | undefined> {
  return durableGroupLimitFields(adoptRemote && hasOwn(projected, 'maxRounds') ? projected : existing)
}

function wirePatch(read: (key: GroupLimitKey) => unknown): GroupLimitsWire {
  const patch: GroupLimitsWire = {}

  for (const key of GROUP_LIMIT_KEYS) {
    const value = durableGroupLimit(read(key), key)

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

/** The valid caps a room-settings shape names (null and out-of-range values left out). */
export function wireGroupLimits(settings: GroupLimitsWire | null | undefined): GroupLimitsWire {
  return wirePatch(key => settings?.[WIRE_KEY[key]])
}

const positiveWhole = (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined

/** A hosted room's caps in force: its driver's answer (any positive cap: the owner's config may sit
 *  above a room's range), else the room's own setting, else the default. */
export function hostedGroupLimits(
  driver: GroupLimitsWire | null | undefined,
  settings: GroupLimitsWire | null | undefined
): GroupLimits {
  const pick = (key: GroupLimitKey) =>
    positiveWhole(driver?.[WIRE_KEY[key]]) ??
    durableGroupLimit(settings?.[WIRE_KEY[key]], key) ??
    GROUP_LIMIT_DEFAULTS[key]

  return { maxMessages: pick('maxMessages'), maxRounds: pick('maxRounds') }
}

/** A field's text read as a cap: clamped into its range; blank or unreadable text is no cap. */
export function parseGroupLimit(text: string, key: GroupLimitKey): number | undefined {
  const value = Number(String(text).trim())

  if (!String(text).trim() || !Number.isFinite(value)) {
    return undefined
  }

  const { max, min } = GROUP_LIMIT_RANGE[key]

  return Math.min(max, Math.max(min, Math.round(value)))
}

/** The caps a draft changed from where it started (field text by cap), each clamped into its range;
 *  a field left as it was, emptied or unreadable changes nothing. */
export function changedGroupLimits(
  initial: Readonly<GroupLimits>,
  text: Readonly<Record<GroupLimitKey, string>>
): Partial<GroupLimits> {
  const changed: Partial<GroupLimits> = {}

  for (const key of GROUP_LIMIT_KEYS) {
    const value = text[key].trim() === String(initial[key]) ? undefined : parseGroupLimit(text[key], key)

    if (value !== undefined && value !== initial[key]) {
      changed[key] = value
    }
  }

  return changed
}
