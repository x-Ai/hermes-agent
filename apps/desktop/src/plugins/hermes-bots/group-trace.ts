/**
 * What a member DID during a room turn, kept beside its reply: its reasoning, tool calls and interim
 * words as chat message parts, the parts the 1:1 chat renders a reply from, so the room draws them
 * with the chat's own renderer (`ActivityTranscript`, `group-trace-view.tsx`). Live, the parts grow
 * from the member session's gateway frames (`group-trace-live.ts`); a turn heard without frames takes
 * them from its stored transcript rows (`group-trace-capture.ts`).
 *
 * A trace is window-local richness like an entry's images: it rides the plugin-storage room log and
 * never the bounded ui_meta mirror. The room log persists to localStorage, so a finished trace is
 * compacted to a per-entry budget, and the traces of one room share a budget, the oldest dropped
 * first: the conversation itself never pays for its traces. Compaction keeps every step the chat
 * would draw (its row, command, path, exit code and duration) and cuts long outputs and thoughts
 * harder and harder until the trace fits; only a turn too long for even the tightest cut loses its
 * oldest steps. Budgets are String.length code units of stored JSON.
 */

import type { ChatMessagePart } from '@hermes/plugin-sdk'

export interface GroupTurnTrace {
  /** The turn's activity id. The live render and the finished one share it, so tool disclosures and
   *  measured thinking times carry over when the reply lands. */
  id: string
  parts: ChatMessagePart[]
  /** Parts cut from the FRONT when even the tightest output cut did not fit; the newest are kept. */
  dropped?: number
}

/** A caller-owned slot the turn engine fills with the finished turn's trace —
 *  threaded instead of returned so the turn's public `string | null` contract
 *  (and its tests) stay unchanged. */
export interface GroupTurnTraceSink {
  trace?: GroupTurnTrace | null
}

export const GROUP_TRACE_TEXT_CHARS = 4_000
export const GROUP_TRACE_REASONING_CHARS = 8_000
/** One string inside a tool call's arguments or output. */
export const GROUP_TRACE_FIELD_CHARS = 8_000
export const GROUP_TRACE_DIFF_CHARS = 8_000
/** Items kept of one list inside a tool's output (search matches, directory entries). */
export const GROUP_TRACE_LIST_ITEMS = 100
/** One entry's trace in a room log persisted to localStorage. */
export const GROUP_TRACE_CHARS = 48_000
/** One entry's trace in a hosted room's projection, which is held in memory only. */
export const GROUP_HOSTED_TRACE_CHARS = 256_000
/** All traces of one room log persisted to localStorage: a fixed ceiling on what traces add to the
 *  log's own budget. */
export const GROUP_CHAT_TRACE_RETAIN_CHARS = 160_000
/** All traces of a hosted room's projection, which is held in memory only. */
export const GROUP_CHAT_HOSTED_TRACE_RETAIN_CHARS = 2_000_000
export const GROUP_TRACE_TRUNCATION_MARK = '… [truncated]'
// Share of a cut string's room kept from its head; the rest comes from its tail (the backend's
// `tools/results.py::HEAD_RATIO`).
const GROUP_TRACE_HEAD_RATIO = 0.4

/** `text` within `limit`, its middle cut: a traceback or a command's output names the failure on
 *  its LAST lines (the exception, the exit status), so a head-only cut kept the frames and lost the
 *  error. */
export function clampTraceText(text: string, limit: number): string {
  const raw = String(text || '')

  if (raw.length <= limit) {
    return raw
  }

  const room = Math.max(0, limit - GROUP_TRACE_TRUNCATION_MARK.length)
  const head = Math.floor(room * GROUP_TRACE_HEAD_RATIO)
  const tail = room - head

  return `${raw.slice(0, head)}${GROUP_TRACE_TRUNCATION_MARK}${tail ? raw.slice(-tail) : ''}`
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** Shape guard for a trace about to be stored or rendered: an id and parts that each name a type. */
export function isGroupTurnTrace(value: unknown): value is GroupTurnTrace {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    Array.isArray(value.parts) &&
    value.parts.every(part => isRecord(part) && typeof part.type === 'string')
  )
}

// A room log written before traces were chat parts holds `{ steps }` traces. They are drawn through
// the same renderer: each step becomes the part it stood for.
interface StoredStep {
  args?: unknown
  context?: unknown
  failed?: unknown
  kind?: unknown
  name?: unknown
  note?: unknown
  text?: unknown
}

function storedArgs(step: StoredStep): Record<string, unknown> {
  if (typeof step.args === 'string') {
    try {
      const parsed: unknown = JSON.parse(step.args)

      if (isRecord(parsed)) {
        return parsed
      }
    } catch {
      // Cut to the old 600-character budget mid-value: the call's preview is what is left of it.
    }
  }

  return typeof step.context === 'string' && step.context ? { context: step.context } : {}
}

function partFromStoredStep(step: StoredStep, index: number): ChatMessagePart | null {
  if ((step.kind === 'reasoning' || step.kind === 'text') && typeof step.text === 'string') {
    return { text: step.text, type: step.kind } as ChatMessagePart
  }

  if (step.kind !== 'tool' || typeof step.name !== 'string') {
    return null
  }

  return {
    args: storedArgs(step),
    isError: step.failed === true,
    result: typeof step.note === 'string' ? step.note : '',
    toolCallId: `trace-${index}`,
    toolName: step.name,
    type: 'tool-call'
  } as ChatMessagePart
}

const readTraces = new WeakMap<object, GroupTurnTrace | null>()

/** The trace a room entry carries, ready to render: a stored chat-parts trace as it is, an older
 *  `{ steps }` trace converted (under `fallbackId`), anything else, or an empty one, null. */
export function readGroupTurnTrace(value: unknown, fallbackId: string): GroupTurnTrace | null {
  if (isGroupTurnTrace(value)) {
    return value.parts.length ? value : null
  }

  if (!isRecord(value) || !Array.isArray(value.steps)) {
    return null
  }

  if (!readTraces.has(value)) {
    const parts = (value.steps as StoredStep[])
      .map((step, index) => (isRecord(step) ? partFromStoredStep(step, index) : null))
      .filter((part): part is ChatMessagePart => part !== null)

    const dropped = typeof value.dropped === 'number' && value.dropped > 0 ? value.dropped : 0

    readTraces.set(value, parts.length ? { id: fallbackId, parts, ...(dropped ? { dropped } : {}) } : null)
  }

  const read = readTraces.get(value) ?? null

  return read && read.id !== fallbackId ? { ...read, id: fallbackId } : read
}

const traceSizes = new WeakMap<object, number>()

/** Stored size of a trace (its JSON length), remembered per trace object. */
export function groupTraceChars(trace: unknown): number {
  if (!trace || typeof trace !== 'object') {
    return 0
  }

  let size = traceSizes.get(trace)

  if (size === undefined) {
    size = JSON.stringify(trace).length
    traceSizes.set(trace, size)
  }

  return size
}

/** How hard one pass cuts a trace's strings and lists. */
interface TraceCuts {
  diff: number
  field: number
  items: number
  reasoning: number
  text: number
}

// Tried in order until the trace fits its budget.
const CUT_TIERS: readonly TraceCuts[] = [
  {
    diff: GROUP_TRACE_DIFF_CHARS,
    field: GROUP_TRACE_FIELD_CHARS,
    items: GROUP_TRACE_LIST_ITEMS,
    reasoning: GROUP_TRACE_REASONING_CHARS,
    text: GROUP_TRACE_TEXT_CHARS
  },
  { diff: 2_000, field: 2_000, items: 40, reasoning: 2_000, text: 2_000 },
  { diff: 500, field: 500, items: 15, reasoning: 800, text: 800 },
  { diff: 120, field: 120, items: 5, reasoning: 300, text: 300 }
]

/** A tool's arguments or output with every long string cut and long lists shortened: the structure
 *  the row reads (a command, a path, a line range, an exit code) stays. */
function compactValue(value: unknown, cuts: TraceCuts): unknown {
  if (typeof value === 'string') {
    return clampTraceText(value, cuts.field)
  }

  if (Array.isArray(value)) {
    return value.slice(0, cuts.items).map(item => compactValue(item, cuts))
  }

  if (isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, compactValue(item, cuts)]))
  }

  return value
}

/** A JSON result string stays a JSON string (the row parses it), its long values cut; prose is cut. */
function compactResult(result: unknown, cuts: TraceCuts): unknown {
  if (typeof result !== 'string') {
    return compactValue(result, cuts)
  }

  try {
    const parsed: unknown = JSON.parse(result)

    if (isRecord(parsed) || Array.isArray(parsed)) {
      return JSON.stringify(compactValue(parsed, cuts))
    }
  } catch {
    // Plain output.
  }

  return clampTraceText(result, cuts.field)
}

function compactMetadata(metadata: Record<string, unknown>, cuts: TraceCuts): Record<string, unknown> {
  const { inline_diff: diff, ...rest } = metadata
  const compact = compactValue(rest, cuts) as Record<string, unknown>

  return typeof diff === 'string' ? { ...compact, inline_diff: clampTraceText(diff, cuts.diff) } : compact
}

function compactToolPart(part: Extract<ChatMessagePart, { type: 'tool-call' }>, cuts: TraceCuts): ChatMessagePart {
  const { argsText: _derived, args, result, toolResultMetadata, ...rest } = part

  return {
    ...rest,
    args: compactValue(args, cuts),
    ...(result !== undefined ? { result: compactResult(result, cuts) } : {}),
    ...(toolResultMetadata
      ? { toolResultMetadata: compactMetadata(toolResultMetadata as Record<string, unknown>, cuts) }
      : {})
  } as ChatMessagePart
}

function compactPart(part: ChatMessagePart, cuts: TraceCuts): ChatMessagePart {
  if (part.type === 'tool-call') {
    return compactToolPart(part, cuts)
  }

  const limit = part.type === 'reasoning' ? cuts.reasoning : part.type === 'text' ? cuts.text : 0

  return limit && 'text' in part ? ({ ...part, text: clampTraceText(part.text, limit) } as ChatMessagePart) : part
}

/** A finished turn's parts as a stored trace within `budget`: every part compacted at the first cut
 *  tier that fits; past the last tier, the newest parts are kept and the cut counted. Null when no
 *  part is left to show. */
export function compactGroupTrace(
  id: string,
  parts: readonly ChatMessagePart[],
  budget = GROUP_TRACE_CHARS
): GroupTurnTrace | null {
  let compacted: ChatMessagePart[] = []

  for (const cuts of CUT_TIERS) {
    compacted = parts.map(part => compactPart(part, cuts))

    if (JSON.stringify(compacted).length <= budget) {
      return compacted.length ? { id, parts: compacted } : null
    }
  }

  let total = 0
  let keep = 0

  for (let i = compacted.length - 1; i >= 0; i--) {
    total += JSON.stringify(compacted[i]).length

    if (keep && total > budget) {
      break
    }

    keep++
  }

  if (!keep) {
    return null
  }

  const dropped = compacted.length - keep

  return dropped ? { dropped, id, parts: compacted.slice(dropped) } : { id, parts: compacted }
}

/** Keep the newest traces of a room log within `budget`; older entries lose
 *  their trace, never their text. The same array comes back when nothing
 *  changes, and only entries that lose a trace are rebuilt. */
export function retainGroupTraces<T extends { trace?: unknown }>(
  log: T[],
  budget = GROUP_CHAT_TRACE_RETAIN_CHARS
): T[] {
  let total = 0
  let cut = -1

  for (let i = log.length - 1; i >= 0; i--) {
    const trace = log[i].trace

    if (!trace) {
      continue
    }

    total += groupTraceChars(trace)

    if (total > budget) {
      cut = i

      break
    }
  }

  if (cut === -1) {
    return log
  }

  return log.map((entry, index) => {
    if (index > cut || !entry.trace) {
      return entry
    }

    const { trace: _dropped, ...rest } = entry

    return rest as T
  })
}
