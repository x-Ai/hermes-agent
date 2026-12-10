import { afterEach, describe, expect, it, vi } from 'vitest'

import { GROUP_PROMPT_LOCALES } from './group-prompt-locales'
import { translateBotsIn } from './i18n-test-helper'
import type { GroupMember, GroupMessage } from './types'

// A member's turn prompt follows the UI language, so a zh user's bots answer
// the room in Chinese; the tokens the engine reads back stay literal.

const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

const {
  addFreshThreadRoomContext,
  buildGroupChatTurnPrompt,
  formatGroupChatLine,
  groupAddressedNudgeSuffix,
  GROUP_PROMPT_HEADER_PREFIX
} = await import('./group-round-prompt')

const { setPluginCtx } = await import('./shared')

function useLocale(locale: keyof typeof GROUP_PROMPT_LOCALES) {
  setPluginCtx({ i18n: { t: translateBotsIn(locale) } } as never)
}

afterEach(() => setPluginCtx(null))

const members: GroupMember[] = [
  { name: 'alpha', title: '' },
  { name: 'beta', title: '' }
]

describe('group turn prompt locale', () => {
  it('writes the zh prompt in Chinese around the literal opener and (pass)', () => {
    useLocale('zh')

    const line = formatGroupChatLine(
      {
        from: { kind: 'user', name: '小王' },
        images: [{ kind: 'image', name: 'a.png' }],
        text: '大家好'
      } as GroupMessage,
      'alpha'
    )

    expect(line).toBe('小王（用户）: 大家好 [附图: a.png]')

    const prompt = buildGroupChatTurnPrompt({ deltaLines: [line], groupName: '设计组', members, viewer: members[0] })

    expect(
      prompt.startsWith(`${GROUP_PROMPT_HEADER_PREFIX}设计组"] 你是 @alpha，与 @beta 以及用户共同参与这个群聊`)
    ).toBe(true)
    expect(prompt).toContain('本群规则：')
    expect(prompt).toContain('"(pass)"')
    expect(prompt).not.toContain('Rules for this room')
    expect(prompt).not.toContain('。')
    expect(groupAddressedNudgeSuffix()).toContain('"(pass)"')
  })

  it('splices fresh-thread context above a delta header worded before a language switch', () => {
    useLocale('zh')
    const prompt = buildGroupChatTurnPrompt({ deltaLines: ['x'], groupName: 'G', members, viewer: members[0] })

    useLocale('en')
    const spliced = addFreshThreadRoomContext(prompt, ['[thread t1] beta: earlier'])

    expect(spliced).toContain(
      `${GROUP_PROMPT_LOCALES.en.historicalContext}\n  [thread t1] beta: earlier\n\n${GROUP_PROMPT_LOCALES.zh.deltaHeader}`
    )
  })

  it.each(Object.entries(GROUP_PROMPT_LOCALES))('%s keeps the tokens the engine reads back', (_locale, copy) => {
    expect(copy.rulePass).toContain('"(pass)"')
    expect(copy.nudgePassed).toContain('"(pass)"')
    expect(copy.nudgePassed).toContain('@everyone')
    expect(copy.ruleMention).toContain('@user')
    expect(copy.intro('@alpha', '@beta')).toContain('@beta')
    expect(copy.intro('@alpha', '')).toContain('@alpha')
  })
})
