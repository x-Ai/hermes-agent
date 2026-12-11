/**
 * Whether a Desktop room waits on the user once its drive comes to rest: the needs-you flag behind the
 * roster badge and the sidebar row (`group-room-row-status.ts`).
 *
 * Members mention @user both to ask and to hand a result over ("@user merged and pushed"), so a
 * mention cannot say on its own whether the room waits. Once the room is idle and a member message
 * since the user's last one mentions @user, one stateless auxiliary-model call (`llm.oneshot`, outside
 * every member session, so no member's prompt cache moves) reads the user's request and the members'
 * messages from that mention on, and answers whether the team cannot go on without the user's reply.
 * A room with no such mention is not waiting and costs no call. When the call fails, or answers
 * neither yes nor no, the mention in the latest member message decides.
 *
 * Each resting point is judged once, and a verdict lands only while the room still stands where the
 * check found it: same last entry, not running again, neither opened nor sent to by the user since.
 */

import { host } from '@hermes/plugin-sdk'

import { $groupChats, $groupNeedsYou } from './group-chat'
import type { GroupMessage } from './types'

const USER_MENTION = /@user\b/i

/** The backend's own one-shot timeout (`agent/oneshot.py`): the socket's 30 s default would cut a
 *  slow auxiliary model off and leave the verdict to the fallback. */
const JUDGE_TIMEOUT_MS = 60_000

// Room messages run to 24k characters. The judge reads the user's request, the member message that
// mentions @user and the last few after it, each cut to its head and its longer tail, where a closing
// question or hand-off sits.
const REQUEST_CHARS = 2000
const MESSAGE_CHARS = 4000
const MESSAGES_AFTER_MENTION = 3

const JUDGE_INSTRUCTIONS = [
  "You check whether a group chat of AI teammates is now waiting on the user. You get the user's latest message to the team and the teammates' messages since then, oldest first; teammates address the user as @user.",
  "Answer yes only when the team cannot go on without the user's reply: a question to the user that nobody answered, a decision or choice that is the user's to make, an approval the team waits for before it acts, or information or access only the user can give.",
  "Answer no when the messages report results, finished work or progress; when whatever is left for the user is optional, a reminder or a suggestion; when a teammate already answered or worked around the question; or when the next step is a teammate's.",
  'Reply with exactly one word: yes or no.'
].join('\n')

/** Bumped each time the user sends to or opens a room: a check begun before then cannot badge it. */
const dismissals = new Map<string, number>()
/** The resting point each room was last judged at, so a later settle of the same point (a stranded
 *  harvest ending with nothing new) neither pays twice nor re-badges a room the user already opened. */
const judgedAt = new Map<string, string>()

function setNeedsYou(group: string, waiting: boolean) {
  $groupNeedsYou.set({ ...$groupNeedsYou.get(), [group]: waiting })
}

function mentionsUser(entry: GroupMessage | undefined) {
  return entry?.from.kind === 'member' && USER_MENTION.test(entry.text)
}

function restingPoint(log: GroupMessage[]) {
  const last = log.at(-1)

  return `${log.length}:${last?.id ?? ''}:${last?.at ?? ''}`
}

function clip(text: string, max: number) {
  if (text.length <= max) {
    return text
  }

  const head = Math.floor(max * 0.3)

  return `${text.slice(0, head)}\n…\n${text.slice(text.length - (max - head))}`
}

function judgeInput(request: GroupMessage | undefined, replies: GroupMessage[]) {
  return [
    ...(request ? ["The user's latest message:", clip(request.text, REQUEST_CHARS), ''] : []),
    'Teammates since then, oldest first:',
    ...replies.flatMap(entry => ['', `[@${entry.from.name}]`, clip(entry.text, MESSAGE_CHARS)])
  ].join('\n')
}

async function judgeWaiting(request: GroupMessage | undefined, replies: GroupMessage[]) {
  const reply = await host.request<{ text?: string }>(
    'llm.oneshot',
    { input: judgeInput(request, replies), instructions: JUDGE_INSTRUCTIONS, max_tokens: 512, temperature: 0 },
    JUDGE_TIMEOUT_MS
  )

  const verdict = /\b(yes|no)\b/i.exec(String(reply?.text ?? ''))?.[1]

  if (!verdict) {
    throw new Error('the needs-you judge answered neither yes nor no')
  }

  return verdict.toLowerCase() === 'yes'
}

/** The user sent to or opened the room: nothing waits on them now, and a check still in flight must
 *  not say otherwise when it lands. */
export function dismissGroupNeedsYou(group: string) {
  dismissals.set(group, (dismissals.get(group) ?? 0) + 1)
  setNeedsYou(group, false)
}

/** Decide whether the room waits on the user, now that its drive has come to rest. */
export async function settleGroupNeedsYou(group: string) {
  const room = $groupChats.get()[group]

  if (!room || room.canonical || room.running) {
    return
  }

  const log = room.log || []
  const point = restingPoint(log)
  const lastUser = log.findLastIndex(entry => entry.from.kind === 'user')
  const replies = log.slice(lastUser + 1)
  const mention = replies.findLastIndex(mentionsUser)

  if (mention < 0 || judgedAt.get(group) === point) {
    return
  }

  judgedAt.set(group, point)
  const dismissed = dismissals.get(group) ?? 0

  const waiting = await judgeWaiting(log[lastUser], [
    replies[mention],
    ...replies.slice(mention + 1).slice(-MESSAGES_AFTER_MENTION)
  ]).catch(() => mentionsUser(replies.at(-1)))

  const current = $groupChats.get()[group]

  const unmoved = current && !current.running && restingPoint(current.log || []) === point

  if (unmoved && (dismissals.get(group) ?? 0) === dismissed) {
    setNeedsYou(group, waiting)
  }
}
