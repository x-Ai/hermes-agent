import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it } from 'vitest'

import { RootTooltipProvider } from '@/components/ui/tooltip'
import { I18nProvider } from '@/i18n'
import { zh } from '@/i18n/zh'
import { $globalNavCollapsed, $globalNavDragWidth, $globalNavWidth, GLOBAL_NAV_DEFAULT_WIDTH } from '@/store/global-nav'

import { SimplifiedGlobalNav } from './simplified-global-nav'

afterEach(() => {
  cleanup()
  $globalNavDragWidth.set(null)
  $globalNavCollapsed.set(false)
  $globalNavWidth.set(GLOBAL_NAV_DEFAULT_WIDTH)
})

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
it('localizes the global nav resize hints, labels, and announcements in Chinese', async () => {
  const copy = zh.portalUi.sidebar

  render(
    <I18nProvider configClient={null} initialLocale="zh">
      <MemoryRouter initialEntries={['/']}>
        <RootTooltipProvider>
          <SimplifiedGlobalNav onNavigate={() => {}} />
        </RootTooltipProvider>
      </MemoryRouter>
    </I18nProvider>
  )

  const handle = screen.getByRole('separator')
  expect(handle.getAttribute('aria-label')).toBe(copy.resizeOrCollapseSidebar)
  expect(handle.getAttribute('aria-valuetext')).toBe(copy.navExpandedWidth(GLOBAL_NAV_DEFAULT_WIDTH))

  fireEvent.pointerEnter(handle)
  expect((await screen.findByRole('tooltip')).textContent).toContain(copy.resizeHintCollapse)
  fireEvent.pointerLeave(handle)

  fireEvent.click(screen.getByRole('button', { name: copy.collapseSidebar }))
  expect(screen.getByText(copy.sidebarCollapsed)).toBeTruthy()
  expect(screen.getByRole('button', { name: copy.expandSidebar })).toBeTruthy()
  expect(handle.getAttribute('aria-label')).toBe(copy.expandSidebar)
  expect(handle.getAttribute('aria-valuetext')).toBe(copy.navCollapsed)

  fireEvent.pointerEnter(handle)
  expect((await screen.findByRole('tooltip')).textContent).toContain(copy.resizeHintExpand)

  act(() => {
    fireEvent.click(screen.getByRole('button', { name: copy.expandSidebar }))
  })
  expect(screen.getByText(copy.sidebarExpanded)).toBeTruthy()
})
