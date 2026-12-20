/**
 * A group chat's own discussion caps (group-limits.ts): what a Desktop room's drive runs under, what
 * a dialog's fields turn into, and what a hosted room shows as enforced.
 */

import { describe, expect, it } from 'vitest'

import type { HostedRoomState } from './canonical-room-model'
import {
  assignGroupLimits,
  changedGroupLimits,
  editableGroupLimits,
  groupChatLimits,
  hostedGroupLimits
} from './group-limits'
import type { GroupChat } from './types'

describe('a Desktop room', () => {
  it('runs under 3 rounds, 10 messages, and 30 min timeout until it has caps of its own', () => {
    expect(groupChatLimits({})).toEqual({ maxMessages: 10, maxRounds: 3, turnTimeoutMinutes: 30 })
    expect(groupChatLimits({ maxMessages: 120, maxRounds: 25, turnTimeoutMinutes: 0 })).toEqual({
      maxMessages: 120,
      maxRounds: 25,
      turnTimeoutMinutes: 0
    })
  })

  // Non-positive (or negative for timeout), fractional, unsafe, or non-numeric values fall back to the defaults.
  it.each([
    ['zero rounds/messages', { maxMessages: 0, maxRounds: 0 }],
    ['negative', { maxMessages: -5, maxRounds: -1, turnTimeoutMinutes: -10 }],
    ['fractional', { maxMessages: 2.5, maxRounds: 1.5, turnTimeoutMinutes: 12.5 }],
    [
      'unsafe integer',
      { maxMessages: Number.MAX_SAFE_INTEGER + 1, maxRounds: Infinity, turnTimeoutMinutes: Number.MAX_SAFE_INTEGER + 1 }
    ],
    ['not a number', { maxMessages: '24', maxRounds: '6', turnTimeoutMinutes: '0' }]
  ])('runs under the defaults when a stored cap is %s', (_case, stored) => {
    expect(groupChatLimits(stored as unknown as GroupChat)).toEqual({
      maxMessages: 10,
      maxRounds: 3,
      turnTimeoutMinutes: 30
    })
  })

  it('takes the caps it is given, keeps the ones it is not, and forgets a cap set back to its default', () => {
    const room: Pick<GroupChat, 'maxMessages' | 'maxRounds' | 'turnTimeoutMinutes'> = { maxMessages: 24 }

    assignGroupLimits(room, { maxRounds: 6, turnTimeoutMinutes: 0 })
    expect(groupChatLimits(room)).toEqual({ maxMessages: 24, maxRounds: 6, turnTimeoutMinutes: 0 })

    assignGroupLimits(room, { maxMessages: 10, turnTimeoutMinutes: 30 })
    expect(room).toEqual({ maxRounds: 6 })
    expect(Object.hasOwn(room, 'maxMessages')).toBe(false)
    expect(Object.hasOwn(room, 'turnTimeoutMinutes')).toBe(false)
  })
})

describe("a dialog's fields", () => {
  const start = { maxMessages: 10, maxRounds: 3, turnTimeoutMinutes: 30 }

  it('report only the caps the person changed', () => {
    expect(changedGroupLimits(start, { maxMessages: '10', maxRounds: '3', turnTimeoutMinutes: '30' })).toEqual({})
    expect(changedGroupLimits(start, { maxMessages: '10', maxRounds: ' 6 ', turnTimeoutMinutes: '30' })).toEqual({
      maxRounds: 6
    })
    expect(changedGroupLimits(start, { maxMessages: '24', maxRounds: '6', turnTimeoutMinutes: '0' })).toEqual({
      maxMessages: 24,
      maxRounds: 6,
      turnTimeoutMinutes: 0
    })
  })

  it('keep any valid whole number, floor values below their min, and round fractions', () => {
    expect(changedGroupLimits(start, { maxMessages: '0', maxRounds: '99', turnTimeoutMinutes: '-5' })).toEqual({
      maxMessages: 1,
      maxRounds: 99,
      turnTimeoutMinutes: 0
    })
    expect(changedGroupLimits(start, { maxMessages: '500', maxRounds: '4.6', turnTimeoutMinutes: '45.4' })).toEqual({
      maxMessages: 500,
      maxRounds: 5,
      turnTimeoutMinutes: 45
    })
  })

  it('change nothing for an emptied, unreadable, or unsafe-integer field, or one that floors back to where it started', () => {
    expect(changedGroupLimits(start, { maxMessages: '', maxRounds: 'many', turnTimeoutMinutes: 'none' })).toEqual({})
    expect(
      changedGroupLimits(start, { maxMessages: '1e30', maxRounds: 'Infinity', turnTimeoutMinutes: '1e30' })
    ).toEqual({})
    expect(
      changedGroupLimits(
        { maxMessages: 1, maxRounds: 1, turnTimeoutMinutes: 0 },
        { maxMessages: '0', maxRounds: '-5', turnTimeoutMinutes: '-5' }
      )
    ).toEqual({})
  })
})

describe('a gateway-hosted room', () => {
  it("shows its driver's caps, which may sit above a room's range when the owner's config does", () => {
    expect(
      hostedGroupLimits(
        { max_messages: 80, max_rounds: 20, turn_timeout_minutes: 0 },
        { max_messages: 24, max_rounds: 6, turn_timeout_minutes: 45 }
      )
    ).toEqual({
      maxMessages: 80,
      maxRounds: 20,
      turnTimeoutMinutes: 0
    })
  })

  it("falls back to the room's own setting, then the defaults, while the driver has not answered", () => {
    expect(hostedGroupLimits(null, { max_messages: null, max_rounds: 6 })).toEqual({ maxMessages: 10, maxRounds: 6 })
    expect(hostedGroupLimits(null, { max_messages: null, max_rounds: 6, turn_timeout_minutes: 0 })).toEqual({
      maxMessages: 10,
      maxRounds: 6,
      turnTimeoutMinutes: 0
    })
    expect(hostedGroupLimits({}, undefined, { includeTurnTimeout: true })).toEqual({
      maxMessages: 10,
      maxRounds: 3,
      turnTimeoutMinutes: 30
    })
    expect(hostedGroupLimits({}, undefined)).toEqual({ maxMessages: 10, maxRounds: 3 })
  })

  it("offers its caps for editing only where its gateway keeps a room's own", () => {
    const canonical = { connectionId: 'local', profile: 'default', roomId: 'r1' }
    const hosted: HostedRoomState = { context: null, notices: {}, routingModes: [] }

    expect(editableGroupLimits({ canonical, hosted })).toBeUndefined()
    expect(
      editableGroupLimits({
        canonical,
        hosted: { ...hosted, limits: { maxMessages: 80, maxRounds: 20, turnTimeoutMinutes: 0 } }
      })
    ).toEqual({ maxMessages: 80, maxRounds: 20, turnTimeoutMinutes: 0 })
    expect(editableGroupLimits({ maxRounds: 6 })).toEqual({ maxMessages: 10, maxRounds: 6, turnTimeoutMinutes: 30 })
  })
})
