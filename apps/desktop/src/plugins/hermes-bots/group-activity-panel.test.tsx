// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { GroupActivityEntry } from './group-activity'
import { GroupActivityPanel } from './group-activity-panel'
import { translateBots } from './i18n-test-helper'

vi.mock('@hermes/plugin-sdk', async () => {
  const { createGroupGateway, pluginSdkMock } = await import('./group-test-utils')
  const base = await pluginSdkMock(createGroupGateway().host)

  return {
    ...base,
    Button: ({ children, onClick }: { children?: ReactNode; onClick?: () => void }) => (
      <button onClick={onClick} type="button">
        {children}
      </button>
    ),
    Codicon: () => null,
    RowButton: ({
      'aria-controls': ariaControls,
      'aria-expanded': ariaExpanded,
      children,
      onClick
    }: {
      'aria-controls'?: string
      'aria-expanded'?: boolean
      children?: ReactNode
      onClick?: () => void
    }) => (
      <button aria-controls={ariaControls} aria-expanded={ariaExpanded} onClick={onClick} type="button">
        {children}
      </button>
    ),
    Tip: ({ children }: { children: ReactNode }) => children,
    cn: (...values: unknown[]) => values.filter(Boolean).join(' '),
    relativeTime: () => '1s ago',
    useI18n: () => ({ locale: 'en' }),
    usePluginI18n: () => translateBots
  }
})

afterEach(cleanup)

function makeActivity(count: number): GroupActivityEntry[] {
  return Array.from({ length: count }, (_, index) => ({
    at: 1_000 + index,
    epoch: 1,
    kind: 'replied' as const,
    member: `agent-${index + 1}`
  }))
}

describe('GroupActivityPanel', () => {
  it('renders up to 5 expanded items without capping height or enabling scroll', () => {
    const { container } = render(
      <GroupActivityPanel activity={makeActivity(5)} group="Team" onStop={vi.fn()} running={false} />
    )

    fireEvent.click(screen.getByRole('button', { name: /Activity/ }))

    const list = container.querySelector<HTMLElement>('[data-room-activity-list]')
    expect(list).toBeTruthy()
    expect(list?.hasAttribute('data-scrollable')).toBe(false)
    expect(list?.className).not.toContain('overflow-y-auto')
    expect(list?.className).not.toContain('max-h-')
    expect(list?.children).toHaveLength(5)
  })

  it('caps the expanded list to 5 visible rows and enables scrolling when more than 5 items exist', () => {
    const { container } = render(
      <GroupActivityPanel activity={makeActivity(6)} group="Team" onStop={vi.fn()} running={false} />
    )

    fireEvent.click(screen.getByRole('button', { name: /Activity/ }))

    const list = container.querySelector<HTMLElement>('[data-room-activity-list]')
    expect(list).toBeTruthy()
    expect(list?.hasAttribute('data-scrollable')).toBe(true)
    expect(list?.className).toContain('overflow-y-auto')
    expect(list?.className).toContain('overscroll-contain')
    expect(list?.className).toContain('max-h-[calc(5*1.25rem+4*0.125rem)]')
    expect(list?.children).toHaveLength(6)
    expect(list?.firstElementChild?.textContent).toContain('agent-6')
    expect(list?.lastElementChild?.textContent).toContain('agent-1')
  })

  it('keeps a resting scrollbar thumb rule in both Portal and Classic stylesheets', () => {
    const redesignCss = readFileSync(
      resolve(import.meta.dirname, '../../components/assistant-ui/thread/redesign.css'),
      'utf8'
    )
    const classicCss = readFileSync(resolve(import.meta.dirname, '../../styles.css'), 'utf8')

    expect(redesignCss).toContain('[data-room-activity-list][data-scrollable]::-webkit-scrollbar-thumb')
    expect(classicCss).toContain('[data-room-activity-list][data-scrollable]::-webkit-scrollbar-thumb')
  })
})
