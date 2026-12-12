/**
 * The gateway's chat markdown: fenced code blocks plus inline `code`, **strong**,
 * _em_ and *em*.
 *
 * Messaging handlers write this line-oriented dialect, not CommonMark: each
 * platform adapter (`format_message`) stashes the fences and inline code, then
 * rewrites the inline marks, and leaves every space, indent and newline as
 * written. Column-padded output and 4-space indented lists rely on that, and a
 * CommonMark renderer would turn the indented lines into code blocks and drop
 * the alignment. This parses the same marks the same way.
 *
 * Text inside a fence or a code span is never parsed. `_` follows CommonMark's
 * intraword rule, so snake_case keys (`session_scope: auto`) stay text.
 */

export type InlineMarkdownToken =
  | { kind: 'code'; text: string }
  | { kind: 'em'; children: InlineMarkdownToken[] }
  | { kind: 'strong'; children: InlineMarkdownToken[] }
  | { kind: 'text'; text: string }

export type ChatMarkdownBlock =
  | { kind: 'fence'; lang: string; code: string }
  | { kind: 'inline'; tokens: InlineMarkdownToken[] }

// An unclosed fence runs to the end, as in CommonMark (a truncated tail still reads as code).
const FENCE_RE = /^```(?<lang>[^`\n]*)\n(?<code>[\s\S]*?)(?:^```[ \t]*$|(?![\s\S]))/gm

const INLINE_MARK_RE = new RegExp(
  [
    // A code span closes on a backtick run as long as the one that opened it.
    /(?<!`)(?<ticks>`+)(?!`)(?<code>[^\n]*?[^`\n])\k<ticks>(?!`)/.source,
    /\*\*(?=\S)(?<strong>[^\n]*?\S)\*\*/.source,
    /(?<![\p{L}\p{N}_\\])_(?=\S)(?<underscore>[^\n_]*?\S)_(?![\p{L}\p{N}_])/u.source,
    /(?<![\p{L}\p{N}*\\])\*(?=[^\s*])(?<star>[^\n*]*?[^\s*])\*(?![\p{L}\p{N}*])/u.source
  ].join('|'),
  'gu'
)

export function parseChatMarkdown(text: string): ChatMarkdownBlock[] {
  const blocks: ChatMarkdownBlock[] = []
  let cursor = 0

  const pushInline = (slice: string) => {
    if (slice) {
      blocks.push({ kind: 'inline', tokens: parseInlineMarkdown(slice) })
    }
  }

  for (const match of text.matchAll(FENCE_RE)) {
    const index = match.index ?? 0

    // A fence is its own block: the newline that ends the line before it is layout, not text.
    pushInline(text.slice(cursor, index).replace(/\n$/, ''))
    blocks.push({
      kind: 'fence',
      lang: match.groups?.lang?.trim() ?? '',
      code: (match.groups?.code ?? '').replace(/\n$/, '')
    })
    cursor = index + match[0].length

    if (text[cursor] === '\n') {
      cursor += 1
    }
  }

  pushInline(text.slice(cursor))

  return blocks
}

export function parseInlineMarkdown(text: string): InlineMarkdownToken[] {
  const tokens: InlineMarkdownToken[] = []
  let cursor = 0

  for (const match of text.matchAll(INLINE_MARK_RE)) {
    const index = match.index ?? 0
    const { code, star, strong, underscore } = match.groups ?? {}

    if (index > cursor) {
      tokens.push({ kind: 'text', text: text.slice(cursor, index) })
    }

    tokens.push(
      code !== undefined
        ? { kind: 'code', text: code }
        : {
            kind: strong !== undefined ? 'strong' : 'em',
            children: parseInlineMarkdown(strong ?? underscore ?? star ?? '')
          }
    )
    cursor = index + match[0].length
  }

  if (cursor < text.length) {
    tokens.push({ kind: 'text', text: text.slice(cursor) })
  }

  return tokens
}
