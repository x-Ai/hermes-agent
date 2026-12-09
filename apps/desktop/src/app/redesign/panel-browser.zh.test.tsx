import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { browserTabLabel } from '@/app/chat/preview-tile'
import { PreviewBrowserBar } from '@/app/chat/right-rail/preview-browser-bar'
import { I18nProvider } from '@/i18n'
import { setInterfaceMode } from '@/store/interface-mode'
import { $shellChoice } from '@/store/shell-variant'

import { PortalPanelAddToolMenu } from './portal-tab-overflow'

afterEach(() => {
  cleanup()
  $shellChoice.set(null)
})

const zh = (children: React.ReactNode) =>
  render(
    <I18nProvider configClient={null} initialLocale="zh">
      {children}
    </I18nProvider>
  )

/** Radix opens a menu on a primary-button pointer down. */
const openMenu = (trigger: HTMLElement) => fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false })

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('the side panel’s browser in Simplified Chinese', () => {
  it('names the Browser in the panel’s Open in this panel menu', () => {
    $shellChoice.set(true)
    zh(<PortalPanelAddToolMenu groupId="g" shownPanes={[]} />)

    openMenu(screen.getByRole('button', { name: '在此面板中打开' }))

    expect(screen.getByRole('menuitem', { name: '浏览器' })).toBeTruthy()
    expect(screen.queryByText('Browser')).toBeNull()
  })

  it('heads the console and DevTools toggles with 开发者', () => {
    $shellChoice.set(true)
    setInterfaceMode('advanced')
    zh(
      <PreviewBrowserBar
        canGoBack={false}
        canGoForward={false}
        consoleOpen={false}
        devToolsOpen={false}
        loading={false}
        onBack={vi.fn()}
        onForward={vi.fn()}
        onNavigate={vi.fn()}
        onPopOut={vi.fn()}
        onReload={vi.fn()}
        onToggleConsole={vi.fn()}
        onToggleDevTools={vi.fn()}
        url="https://example.com"
      />
    )

    openMenu(screen.getByRole('button', { name: '更多操作' }))

    expect(screen.getByText('开发者')).toBeTruthy()
    expect(screen.queryByText('Developer')).toBeNull()
  })

  it('calls a blank Browser tab 浏览器 until the page has a title or a host', () => {
    zh(null)

    expect(browserTabLabel({ kind: 'url', label: 'Browser', source: 'about:blank', url: 'about:blank' })).toBe('浏览器')
    expect(browserTabLabel({ kind: 'url', label: '', source: '', url: 'https://www.example.com/a' })).toBe(
      'example.com'
    )
  })
})
