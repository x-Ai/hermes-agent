import { cleanup, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider, resolveTranslations, setRuntimeI18nLocale } from '@/i18n'

vi.mock('@assistant-ui/react', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useAuiState: (select: (state: unknown) => unknown) =>
    select({ message: { id: 'msg-1', status: { type: 'complete' } }, thread: { isRunning: false } })
}))

const { ConnectorExecution } = await import('./connector-tool')

afterEach(() => {
  cleanup()
  setRuntimeI18nLocale('en')
})

describe('ConnectorExecution bridged built-in tool', () => {
  it('titles a tool_call to session_search in the UI language, not the gateway phrase', () => {
    setRuntimeI18nLocale('zh')
    // What a reloaded transcript carries: the REST projection labels the call in the profile's
    // unset display.language (English) while the window renders Chinese.
    const args = {
      arguments: { mode: 'recall', query: '' },
      hermes_tool_labels: [
        {
          action: '',
          app: 'Searching past sessions',
          emoji: '',
          kind: 'tool',
          name: 'session_search',
          preview: 'recall: ""',
          text: 'Searching past sessions'
        }
      ],
      name: 'session_search'
    }

    const props = {
      args,
      isError: false,
      result: { count: 41, mode: 'recall' },
      toolCallId: 'call-1',
      toolName: 'tool_call'
    } as unknown as ComponentProps<typeof ConnectorExecution>

    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <ConnectorExecution {...props} />
      </I18nProvider>
    )

    // The wording the active shell renders (the redesign by default), as a direct call would.
    expect(screen.getByText(resolveTranslations('zh').assistant.tool.titles.session_search.done)).toBeTruthy()
    expect(screen.queryByText(/Searching past sessions/)).toBeNull()
  })
})
