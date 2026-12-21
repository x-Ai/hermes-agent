// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '@/i18n'
import { $confirmRequest } from '@/store/confirm'
import { $notifications, clearNotifications } from '@/store/notifications'

import { useLocalDeviceSwitch } from './local-device-switch'

vi.mock('@/components/remote-setup/first-run', () => ({ FirstRunRemoteSetup: () => null }))

function inChinese({ children }: { children: ReactNode }) {
  return (
    <I18nProvider configClient={null} initialLocale="zh">
      {children}
    </I18nProvider>
  )
}

function toastText(): string {
  return $notifications
    .get()
    .map(toast => [toast.title, toast.message, toast.detail].join('\n'))
    .join('\n')
}

afterEach(() => {
  cleanup()
  clearNotifications()
  $confirmRequest.set(null)
  delete (window as { hermesDesktop?: unknown }).hermesDesktop
  delete window.document.documentElement.dataset.hermesDesktopHost
})

const pickThisDevice = () =>
  renderHook(() => useLocalDeviceSwitch()).result.current.request({ connectionId: 'local', label: 'This device' })

// Electron with no probe bridge fails closed: picking This device asks before any install.
it('asks before installing Hermes on This device when the install cannot be confirmed', async () => {
  void pickThisDevice()

  await expect.poll(() => $confirmRequest.get()).not.toBeNull()
})

// A Webapp tab's `local` is the gateway serving the page: picking it never offers an install.
it('switches a Webapp tab to its own gateway without an install prompt', async () => {
  window.document.documentElement.dataset.hermesDesktopHost = 'browser'

  const picked = pickThisDevice()
  await new Promise(resolve => setTimeout(resolve, 0))

  expect($confirmRequest.get()).toBeNull()
  await expect(picked).resolves.toBe(true)
})

// The statusbar switcher, the profile dropdown and the fleet rail all hand the
// hook the local registry label as it is stored: English "This device". The
// toast is presentation, so it must name the machine in the UI language.
describe('useLocalDeviceSwitch', () => {
  it('names This device in the UI language when the install probe fails', async () => {
    ;(window as { hermesDesktop?: unknown }).hermesDesktop = {
      probeLocalBackend: vi.fn().mockRejectedValue(new Error('probe unavailable'))
    }

    const { result } = renderHook(() => useLocalDeviceSwitch(), { wrapper: inChinese })
    let accepted: boolean | undefined

    await act(async () => {
      accepted = await result.current.request({ connectionId: 'local', label: 'This device' })
    })

    expect(accepted).toBe(false)
    expect($notifications.get()).toEqual([expect.objectContaining({ kind: 'error', message: '无法连接到 本设备' })])
    expect(toastText()).not.toContain('This device')
  })
})
