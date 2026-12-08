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
  it('runs under 3 rounds and 10 messages until it has caps of its own', () => {
    expect(groupChatLimits({})).toEqual({ maxMessages: 10, maxRounds: 3 })
    expect(groupChatLimits({ maxMessages: 24, maxRounds: 6 })).toEqual({ maxMessages: 24, maxRounds: 6 })
  })

  // A record another build or a hand edit wrote must not run a drive past the gateway's ceilings.
  it.each([
    ['above the ceiling', { maxMessages: 61, maxRounds: 11 }],
    ['zero', { maxMessages: 0, maxRounds: 0 }],
    ['fractional', { maxMessages: 2.5, maxRounds: 1.5 }],
    ['not a number', { maxMessages: '24', maxRounds: '6' }]
  ])('runs under the defaults when a stored cap is %s', (_case, stored) => {
    expect(groupChatLimits(stored as unknown as GroupChat)).toEqual({ maxMessages: 10, maxRounds: 3 })
  })

  it('takes the caps it is given, keeps the ones it is not, and forgets a cap set back to its default', () => {
    const room: Pick<GroupChat, 'maxMessages' | 'maxRounds'> = { maxMessages: 24 }

    assignGroupLimits(room, { maxRounds: 6 })
    expect(groupChatLimits(room)).toEqual({ maxMessages: 24, maxRounds: 6 })

    assignGroupLimits(room, { maxMessages: 10 })
    expect(room).toEqual({ maxRounds: 6 })
    expect(Object.hasOwn(room, 'maxMessages')).toBe(false)
  })
})

describe("a dialog's fields", () => {
  const start = { maxMessages: 10, maxRounds: 3 }

  it('report only the caps the person changed', () => {
    expect(changedGroupLimits(start, { maxMessages: '10', maxRounds: '3' })).toEqual({})
    expect(changedGroupLimits(start, { maxMessages: '10', maxRounds: ' 6 ' })).toEqual({ maxRounds: 6 })
    expect(changedGroupLimits(start, { maxMessages: '24', maxRounds: '6' })).toEqual({ maxMessages: 24, maxRounds: 6 })
  })

  it('clamp a cap into its range and round it to a whole number', () => {
    expect(changedGroupLimits(start, { maxMessages: '0', maxRounds: '99' })).toEqual({ maxMessages: 1, maxRounds: 10 })
    expect(changedGroupLimits(start, { maxMessages: '500', maxRounds: '4.6' })).toEqual({
      maxMessages: 60,
      maxRounds: 5
    })
  })

  it('change nothing for an emptied or unreadable field, or one that clamps back to where it started', () => {
    expect(changedGroupLimits(start, { maxMessages: '', maxRounds: 'many' })).toEqual({})
    expect(changedGroupLimits({ maxMessages: 60, maxRounds: 10 }, { maxMessages: '80', maxRounds: '12' })).toEqual({})
  })
})

describe('a gateway-hosted room', () => {
  it("shows its driver's caps, which may sit above a room's range when the owner's config does", () => {
    expect(hostedGroupLimits({ max_messages: 80, max_rounds: 20 }, { max_messages: 24, max_rounds: 6 })).toEqual({
      maxMessages: 80,
      maxRounds: 20
    })
  })

  it("falls back to the room's own setting, then the defaults, while the driver has not answered", () => {
    expect(hostedGroupLimits(null, { max_messages: null, max_rounds: 6 })).toEqual({ maxMessages: 10, maxRounds: 6 })
    expect(hostedGroupLimits({}, undefined)).toEqual({ maxMessages: 10, maxRounds: 3 })
  })

  it("offers its caps for editing only where its gateway keeps a room's own", () => {
    const canonical = { connectionId: 'local', profile: 'default', roomId: 'r1' }
    const hosted: HostedRoomState = { context: null, notices: {}, routingModes: [] }

    expect(editableGroupLimits({ canonical, hosted })).toBeUndefined()
    expect(
      editableGroupLimits({ canonical, hosted: { ...hosted, limits: { maxMessages: 80, maxRounds: 20 } } })
    ).toEqual({ maxMessages: 80, maxRounds: 20 })
    expect(editableGroupLimits({ maxRounds: 6 })).toEqual({ maxMessages: 10, maxRounds: 6 })
  })
})
