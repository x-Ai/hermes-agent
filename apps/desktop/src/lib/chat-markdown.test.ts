import { describe, expect, it } from 'vitest'

import { parseChatMarkdown, parseInlineMarkdown } from './chat-markdown'

describe('parseInlineMarkdown', () => {
  it('reads the gateway status line marks: strong label, code value, em note', () => {
    expect(
      parseInlineMarkdown('**累计计费 tokens：** 22,294 _（并非当前上下文大小，请使用 `/context` 查看）_')
    ).toEqual([
      { kind: 'strong', children: [{ kind: 'text', text: '累计计费 tokens：' }] },
      { kind: 'text', text: ' 22,294 ' },
      {
        kind: 'em',
        children: [
          { kind: 'text', text: '（并非当前上下文大小，请使用 ' },
          { kind: 'code', text: '/context' },
          { kind: 'text', text: ' 查看）' }
        ]
      }
    ])
  })

  it('reads the /whoami and /context marks next to CJK punctuation', () => {
    expect(parseInlineMarkdown('**你**——local（私聊）')).toEqual([
      { kind: 'strong', children: [{ kind: 'text', text: '你' }] },
      { kind: 'text', text: '——local（私聊）' }
    ])
    expect(parseInlineMarkdown('约 493 tokens\n_（代理首次回复后可查看完整的压缩与吞吐量统计）_')).toEqual([
      { kind: 'text', text: '约 493 tokens\n' },
      { kind: 'em', children: [{ kind: 'text', text: '（代理首次回复后可查看完整的压缩与吞吐量统计）' }] }
    ])
  })

  it('reads *em* the way the platform adapters do', () => {
    expect(parseInlineMarkdown('*3 more available — type `/model <name>` directly*')).toEqual([
      {
        kind: 'em',
        children: [
          { kind: 'text', text: '3 more available — type ' },
          { kind: 'code', text: '/model <name>' },
          { kind: 'text', text: ' directly' }
        ]
      }
    ])
  })

  it('keeps snake_case keys, bullets and lone marks as text', () => {
    for (const line of [
      '  session_scope: auto',
      'a_b_c',
      '2 ** 3',
      'price * qty',
      '* a bullet',
      '`unclosed',
      '_ spaced _'
    ]) {
      expect(parseInlineMarkdown(line)).toEqual([{ kind: 'text', text: line }])
    }
  })

  it('never reads marks inside a code span', () => {
    expect(parseInlineMarkdown('`**not bold** _nor em_`')).toEqual([{ kind: 'code', text: '**not bold** _nor em_' }])
  })

  it('does not join marks across lines', () => {
    const text = '**open\nclose**'

    expect(parseInlineMarkdown(text)).toEqual([{ kind: 'text', text }])
  })
})

describe('parseChatMarkdown', () => {
  it('keeps a fenced diff verbatim: no marks read inside, the fence lines dropped', () => {
    const diff = '-    return f(*args, **kwargs) + g(**kw)\n+    name = _cache_ or _default_'

    expect(parseChatMarkdown(`**Changes:**\n\`\`\`diff\n${diff}\n\`\`\`\n_2 files_`)).toEqual([
      { kind: 'inline', tokens: [{ kind: 'strong', children: [{ kind: 'text', text: 'Changes:' }] }] },
      { kind: 'fence', lang: 'diff', code: diff },
      { kind: 'inline', tokens: [{ kind: 'em', children: [{ kind: 'text', text: '2 files' }] }] }
    ])
  })

  it('keeps the indentation inside a fence and reads an empty one', () => {
    expect(parseChatMarkdown('Enable in config.yaml:\n```\ncheckpoints:\n  enabled: true\n```')).toEqual([
      { kind: 'inline', tokens: [{ kind: 'text', text: 'Enable in config.yaml:' }] },
      { kind: 'fence', lang: '', code: 'checkpoints:\n  enabled: true' }
    ])
    expect(parseChatMarkdown('```\n```')).toEqual([{ kind: 'fence', lang: '', code: '' }])
  })

  it('runs an unclosed fence to the end, as a truncated tail', () => {
    expect(parseChatMarkdown('Last lines:\n```\nline 1\nline **2**')).toEqual([
      { kind: 'inline', tokens: [{ kind: 'text', text: 'Last lines:' }] },
      { kind: 'fence', lang: '', code: 'line 1\nline **2**' }
    ])
  })

  it('reads a mid-line triple-backtick run as a code span, not a fence', () => {
    expect(parseChatMarkdown('a ```inline `tick` ``` b')).toEqual([
      {
        kind: 'inline',
        tokens: [
          { kind: 'text', text: 'a ' },
          { kind: 'code', text: 'inline `tick` ' },
          { kind: 'text', text: ' b' }
        ]
      }
    ])
  })
})
