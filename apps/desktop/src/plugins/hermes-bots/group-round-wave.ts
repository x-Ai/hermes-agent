/**
 * The parallel first round of a Desktop room. When the user's send @-mentions several members (or
 * @all / @everyone), those members start working at once instead of waiting for each other: each
 * turn sees the user's message and none sees a sibling's reply yet. Only the drive's first round
 * runs this way. The rounds after it stay serial, so members still read and build on each other's
 * replies — the room semantics upstream kept when it reverted all-concurrent rounds (5d4aa4fcb2).
 * A send that names nobody, or one member, is the serial round-robin as before.
 *
 * Every member's commit already holds under concurrency (`runGroupRoundMember`): its watermark
 * stops at the log as its turn started, so sibling replies that land meanwhile reach it in the next
 * round exactly once, and only a newer user entry in the thread or a Stop discards its reply.
 */
import { recordGroupActivity } from './group-activity'
import { groupMemberKey } from './group-membership'
import { type GroupRoundMemberContext, runGroupRoundMember } from './group-round-members'
import type { GroupMember } from './types'

/** The responders that start together: in the drive's first round, those the user's send
 *  addressed, capped at the message budget left. Fewer than two is no wave. */
export function groupParallelWave(
  round: number,
  responders: GroupMember[],
  addressedKeys: ReadonlySet<string>,
  budget: number
): GroupMember[] {
  if (round !== 0) {
    return []
  }

  const wave = responders.filter(member => addressedKeys.has(groupMemberKey(member))).slice(0, Math.max(0, budget))

  return wave.length > 1 ? wave : []
}

/** Run the wave's turns at once and wait for every one of them. Resolves to how many members
 *  spoke, or null when the drive must end (Stop, a newer send in the thread, the room went away);
 *  one member's end never abandons its siblings mid-turn. */
export async function runGroupParallelWave(
  context: GroupRoundMemberContext,
  wave: GroupMember[]
): Promise<null | number> {
  if (!wave.length) {
    return 0
  }

  if (!context.isCurrent()) {
    recordGroupActivity(context.group, { kind: 'cancelled', member: null, thread: context.thread })

    return null
  }

  const settled = await Promise.allSettled(wave.map(member => runGroupRoundMember(context, member)))
  let spoke = 0
  let ended = !context.binding.isLive()

  for (const outcome of settled) {
    if (outcome.status === 'rejected') {
      throw outcome.reason
    }

    ended ||= outcome.value === null
    spoke += outcome.value ? 1 : 0
  }

  return ended ? null : spoke
}
