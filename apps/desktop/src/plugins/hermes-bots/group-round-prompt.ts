import { botMentionTag } from './data'
import {
  compactGroupChatSyncText,
  GROUP_CHAT_HISTORY_CHARS,
  GROUP_CHAT_HISTORY_LIMIT,
  GROUP_CHAT_HISTORY_LINE_CHARS,
  groupSpeakerLabel,
  groupThreadOf
} from './group-chat'
import { groupMemberKey } from './group-membership'
import { GROUP_PROMPT_LOCALES } from './group-prompt-locales'
import { botsText } from './i18n'
import type { GroupMember, GroupMessage, GroupMessageAuthor } from './types'

// Openers of Hermes' own control frames (the mid-turn steer marker, the compaction
// handoff, runtime/system notes). A member reply is republished to every peer inside
// a role=user prompt, so a reply reproducing one of these reads as harness input to
// the peers; the opener is relabelled visibly (the words stay, the exact trusted
// shape does not). Genuine user lines are never touched. Keep in sync with
// agent/prompt_builder.py::CONTROL_FRAME_OPENERS (the source of
// gateway/hosted_room_discussion.py::_MEMBER_CONTROL_FRAME_RE).
const MEMBER_CONTROL_FRAME_RE =
  /\[(?=\/?OUT-OF-BAND USER MESSAGE|CONTEXT COMPACTION|CONTEXT SUMMARY\]|PRIOR CONTEXT|Runtime note:|System note:|System:|SYSTEM\]|IMPORTANT:|Planning state preserved|ASYNC DELEGATION)/gi

function relabelMemberControlFrames(text: string) {
  return text.replace(MEMBER_CONTROL_FRAME_RE, '[member-quoted ')
}

/** Viewer identity for a room-log line. A bare string is the local, unsourced
 *  profile name (legacy call sites and single-connection jobs). */
export type GroupChatLineViewer =
  | string
  | (Pick<GroupMember, 'name'> &
      Partial<Pick<GroupMember, 'connectionId' | 'connectionLabel' | 'installId' | 'remoteSource'>>)

/** Room-log line as a member sees it: `Name (user): …` / `Name: …` /
 *  `Name (you): …`. */
export function formatGroupChatLine(entry: GroupMessage, viewer: GroupChatLineViewer, group?: null | string) {
  const copy = botsText().prompt
  // Attachments are staged into each member's session as real payloads; the
  // transcript line names them so the delta text and the bytes line up.
  const attached =
    Array.isArray(entry.images) && entry.images.length
      ? ` ${entry.images
          .map(img => {
            const label =
              img.kind === 'pdf' ? copy.attachedPdf : img.kind === 'file' ? copy.attachedFile : copy.attachedImage

            return `[${label}: ${img.name || copy.unnamedAttachment}]`
          })
          .join(' ')}`
      : ''

  if (entry.from.kind === 'user') {
    return `${entry.from.name || copy.userFallback}${copy.userTag}: ${entry.text}${attached}`
  }

  const suffix = isGroupChatSelf(entry.from, viewer) ? copy.selfTag : ''
  // Cross-connection speakers carry their device so same-named agents on
  // two machines stay tellable apart in every member's transcript.
  const source = entry.from.source ? ` [${entry.from.source}]` : ''

  return `${groupSpeakerLabel(entry.from.name, group)}${suffix}${source}: ${relabelMemberControlFrames(entry.text)}${attached}`
}

/** #114341: a member's turn renders the newest delta lines that fit the
 *  window — GROUP_CHAT_HISTORY_LIMIT entries AND GROUP_CHAT_HISTORY_CHARS
 *  characters, each body first cut to GROUP_CHAT_HISTORY_LINE_CHARS — while
 *  the watermark commit advances past the whole tail, so the head of an
 *  over-long delta is never delivered on any later turn either. Mark the
 *  cut with the exact count — without it a member has no way to know its
 *  view of the room is partial (typically missing the very user instruction
 *  that started the exchange). The newest entry is always kept. */
export function formatGroupDeltaLines(delta: GroupMessage[], viewer: GroupChatLineViewer, group?: null | string) {
  const lines: string[] = []
  let chars = 0

  for (let i = delta.length - 1; i >= 0 && lines.length < GROUP_CHAT_HISTORY_LIMIT; i--) {
    const entry = delta[i]

    const line = formatGroupChatLine(
      { ...entry, text: compactGroupChatSyncText(entry.text, GROUP_CHAT_HISTORY_LINE_CHARS).text },
      viewer,
      group
    )

    if (lines.length && chars + line.length > GROUP_CHAT_HISTORY_CHARS) {
      break
    }

    lines.push(line)
    chars += line.length + 1
  }

  lines.reverse()
  const omitted = delta.length - lines.length

  if (omitted > 0) {
    lines.unshift(botsText().prompt.omitted(omitted))
  }

  return lines
}

/** Sibling-thread lines a freshly minted thread session gets for orientation. */
const FRESH_THREAD_ROOM_CONTEXT_LIMIT = 20

/** Every locale's delta header: the prompt is built before its fresh-thread
 *  context is spliced in, so the splice must find a header worded in a
 *  language the user has since switched away from. */
const GROUP_DELTA_HEADERS = [...new Set(Object.values(GROUP_PROMPT_LOCALES).map(copy => copy.deltaHeader))]

/** A newly-created thread session has no transcript of its sibling threads.
 * Give it a bounded room-level tail without changing the normal per-thread
 * delta: entries from the active thread are already in `deltaLines`, so they
 * are excluded here rather than showing the newest instruction twice. Thread
 * ids stay on each line because chronology can interleave several threads.
 * Room scoping is the caller's job: `log` must be this room's log only;
 * `group` only labels the lines. */
export function formatFreshThreadRoomContext(
  log: GroupMessage[],
  viewer: GroupChatLineViewer,
  activeThread: string,
  group?: null | string
) {
  const candidates = log.filter(entry => groupThreadOf(entry) !== activeThread)
  const copy = botsText().prompt
  const lines: string[] = []
  let chars = 0

  for (let i = candidates.length - 1; i >= 0 && lines.length < FRESH_THREAD_ROOM_CONTEXT_LIMIT; i--) {
    const entry = candidates[i]

    const line = `${copy.threadTag(groupThreadOf(entry))} ${formatGroupChatLine(
      { ...entry, text: compactGroupChatSyncText(entry.text, GROUP_CHAT_HISTORY_LINE_CHARS).text },
      viewer,
      group
    )}`

    if (lines.length && chars + line.length > GROUP_CHAT_HISTORY_CHARS) {
      break
    }

    lines.push(line)
    chars += line.length + 1
  }

  return lines.reverse()
}

/** Insert historical room context before the fresh delta. The explicit label
 * is part of the safety boundary: these are prior messages for orientation,
 * not a second set of current instructions. Empty rooms remain byte-for-byte
 * unchanged. The replacer is a function so `$&`/`$'`-style text in another
 * member's message lands verbatim instead of re-expanding the delta header. */
export function addFreshThreadRoomContext(prompt: string, contextLines: string[]) {
  const marker = GROUP_DELTA_HEADERS.map(header => `\n\n${header}`).find(candidate => prompt.includes(candidate))

  if (!contextLines.length || !marker) {
    return prompt
  }

  const context = ['', '', botsText().prompt.historicalContext, ...contextLines.map(line => `  ${line}`)].join('\n')

  return prompt.replace(marker, () => `${context}${marker}`)
}

function viewerNameOf(viewer: GroupChatLineViewer): string {
  return typeof viewer === 'string' ? viewer : viewer?.name || ''
}

/** Members stamp `from.source` as `connectionLabel || connectionId` (local
 *  ones too, once they know their connection). A string viewer or a member
 *  without a connection exposes no tokens. */
function viewerConnectionSources(viewer: GroupChatLineViewer): string[] {
  if (typeof viewer === 'string') {
    return []
  }

  return [viewer.connectionLabel, viewer.connectionId].filter((token): token is string => Boolean(token))
}

/** Whether `from` is the viewer itself — the one authorship rule for the
 *  `(you)` suffix and for the round's own-entry watermark walk. */
export function isGroupChatSelf(from: GroupMessageAuthor, viewer: GroupChatLineViewer): boolean {
  if (!from.name || from.name !== viewerNameOf(viewer)) {
    return false
  }

  // Gateway identity first: the install_id is the same token on every
  // Desktop, while `source` is whatever THIS Desktop labelled the connection
  // (two Desktops calling one gateway "Central" / "Studio" agree here and
  // disagree below). Only decisive when both sides carry it.
  if (from.gateway && typeof viewer !== 'string' && viewer?.installId) {
    return from.gateway === viewer.installId
  }

  const speakerSource = from.source || ''

  // An unsourced same-name line is local by the room's resolution rule
  // (routing.ts: no source ⇒ `!remoteSource`), so only a local viewer owns it.
  if (!speakerSource) {
    return typeof viewer === 'string' || !viewer?.remoteSource
  }

  return viewerConnectionSources(viewer).includes(speakerSource)
}

interface GroupChatTurnPromptInput {
  deltaLines: string[]
  groupName: string
  members: GroupMember[]
  viewer: GroupMember
}

/** Opens every room-fed turn prompt; group-external-writes.ts tells the room's
 *  own prompts apart from outside writes by it, so it stays literal in every
 *  UI language (the rest of the prompt follows the user's locale). */
export const GROUP_PROMPT_HEADER_PREFIX = '[Group chat: "'

/** The full per-turn payload for one member: participation rules + the room
 *  delta. Rules travel in the turn payload (not SOUL) so every existing bot
 *  can join a group chat without a profile migration. */
export function buildGroupChatTurnPrompt({ groupName, members, viewer, deltaLines }: GroupChatTurnPromptInput) {
  const copy = botsText().prompt
  const viewerKey = groupMemberKey(viewer)
  const peers = members.filter(m => groupMemberKey(m) !== viewerKey)

  const peerNames = peers
    .map(m => {
      const handle = m.title ? `${m.title} (@${botMentionTag(m)})` : `@${botMentionTag(m)}`

      return m.remoteSource ? copy.remotePeer(handle, m.connectionLabel || m.connectionId || '') : handle
    })
    .join(copy.peerSeparator)

  return [
    `${GROUP_PROMPT_HEADER_PREFIX}${groupName}"] ${copy.intro(`@${botMentionTag(viewer)}`, peerNames)}`,
    '',
    copy.deltaHeader,
    ...deltaLines.map(line => `  ${line}`),
    '',
    copy.rulesHeader,
    copy.ruleReply,
    copy.rulePass,
    copy.ruleMention,
    copy.rulePrivacy
  ].join('\n')
}

/** #129443: appended once when a member the user EXPLICITLY addressed
 *  (@mention / @everyone) answered the room's "(pass)". The participation
 *  rules above let a member pass whenever it has nothing new to add, and a
 *  member whose teammate already answered usually has nothing new — so the
 *  redundancy heuristic, not the addressing, ends up deciding. The re-ask
 *  spells the directive out; the engine, not the wording, owns the
 *  invariant (a second "(pass)" is recorded as noncompliance). */
export function groupAddressedNudgeSuffix(): string {
  const copy = botsText().prompt

  return ['', copy.nudgePassed, copy.nudgeDirective].join('\n')
}
