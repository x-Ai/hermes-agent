import { afterEach, expect, it } from 'vitest'

import { setRuntimeI18nLocale } from '@/i18n'
import type { SessionMessage } from '@/types/hermes'

import { toChatMessages } from '.'

afterEach(() => setRuntimeI18nLocale('en'))

function processRowTitle(displayText: string): string {
  const row = {
    role: 'user',
    content: '[IMPORTANT: Background process proc_1 completed normally (exit code 0).]',
    timestamp: 1,
    display_kind: 'process_complete',
    display_metadata: { display_text: displayText }
  } as SessionMessage

  const part = toChatMessages([row])[0].parts[0]

  return part.type === 'text' ? part.text : ''
}

it("renders the backend's process completion title in the UI language, command verbatim", () => {
  setRuntimeI18nLocale('zh')

  expect(processRowTitle('Background Process Finished: cd client && go test -count=1 ./...')).toBe(
    '后台进程已完成：cd client && go test -count=1 ./...'
  )
  expect(processRowTitle('Background Process Failed (exit 1): make test')).toBe('后台进程失败（退出码 1）：make test')
  expect(processRowTitle('Background Process Terminated')).toBe('后台进程已终止')
  expect(processRowTitle('3 Background Processes Finished')).toBe('3 个后台进程已结束')
})

it('keeps English titles byte-identical and leaves unknown wording untouched', () => {
  for (const title of ['Background Process Failed (exit -9): sleep 60', 'Background Process Lost: npm run dev']) {
    expect(processRowTitle(title)).toBe(title)
  }

  setRuntimeI18nLocale('zh')
  expect(processRowTitle('Background Process Exploded: x')).toBe('Background Process Exploded: x')
})
