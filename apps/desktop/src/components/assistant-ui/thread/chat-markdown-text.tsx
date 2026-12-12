import type { FC, ReactNode } from 'react'

import { LogView } from '@/components/ui/log-view'
import { type ChatMarkdownBlock, type InlineMarkdownToken, parseChatMarkdown } from '@/lib/chat-markdown'
import { LinkifiedText } from '@/lib/external-link'

type Kind = InlineMarkdownToken['kind']
type TokenOf<K extends Kind> = Extract<InlineMarkdownToken, { kind: K }>
type TokenRenderers = { readonly [K in Kind]: (token: TokenOf<K>, key: string) => ReactNode }

const TOKEN_RENDERERS: TokenRenderers = {
  code: (token, key) => (
    <code className="font-mono" dir="ltr" key={key}>
      {token.text}
    </code>
  ),
  em: (token, key) => <em key={key}>{renderTokens(token.children, `${key}.`)}</em>,
  strong: (token, key) => (
    <strong className="font-semibold" key={key}>
      {renderTokens(token.children, `${key}.`)}
    </strong>
  ),
  text: (token, key) => <LinkifiedText explicitOnly key={key} pretty={false} text={token.text} />
}

function renderTokens(tokens: InlineMarkdownToken[], prefix: string): ReactNode[] {
  return tokens.map((token, index) => {
    // One renderer per kind; TS cannot correlate the indexed renderer with the token's own kind.
    const render = TOKEN_RENDERERS[token.kind] as (token: InlineMarkdownToken, key: string) => ReactNode

    return render(token, `${prefix}${index}`)
  })
}

const renderBlock = (block: ChatMarkdownBlock, index: number): ReactNode =>
  block.kind === 'fence' ? (
    <LogView className="my-1" data-lang={block.lang || undefined} dir="ltr" key={index}>
      {block.code}
    </LogView>
  ) : (
    <span key={index}>{renderTokens(block.tokens, `${index}.`)}</span>
  )

/**
 * Gateway command text (slash output, command notices) in its chat markdown,
 * every space kept. A fenced block is a block element, so output that has one
 * renders in a div.
 */
export const ChatMarkdownText: FC<{ className?: string; text: string }> = ({ className, text }) => {
  const blocks = parseChatMarkdown(text)
  const Root = blocks.some(block => block.kind === 'fence') ? 'div' : 'span'

  return <Root className={className}>{blocks.map(renderBlock)}</Root>
}
