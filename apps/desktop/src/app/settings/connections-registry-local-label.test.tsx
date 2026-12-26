import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ConfirmHost } from '@/components/confirm-host'
import type { DesktopConnectionsRegistry } from '@/global'
import { I18nProvider } from '@/i18n'
import { $notifications, clearNotifications } from '@/store/notifications'
import { $shellChoice } from '@/store/shell-variant'

import { ConnectionsRegistrySection } from './connections-registry'

// Settings → Connections toasts, read in Chinese. The local entry's registry
// label is English data ("This device"); every toast that names a connection
// must name the local one in the UI language. Classic shell: its rows carry the Test button inline.

// Update all asks each machine for its version first and updates only the ones behind: both are.
vi.mock('@/api/system', async importOriginal => ({
  ...(await importOriginal<object>()),
  checkHermesUpdate: () =>
    Promise.resolve({
      behind: -1,
      can_apply: true,
      current_version: '1.0.2',
      install_method: 'git',
      message: null,
      source_version: '1.0.3',
      update_available: true,
      update_command: 'hermes update'
    })
}))

const list = vi.fn()
const test = vi.fn()
const updateAll = vi.fn()

const registry: DesktopConnectionsRegistry = {
  connections: [
    { id: 'local', kind: 'local', label: 'This device', tokenPreview: null, tokenSet: false },
    {
      authMode: 'token',
      id: 'homelab',
      kind: 'remote',
      label: 'Homelab',
      tokenPreview: '...abc123',
      tokenSet: true,
      url: 'http://homelab.lan:9119'
    }
  ],
  primary: 'local',
  secureTokenStorage: true,
  version: 2
}

function mountInChinese() {
  return render(
    <I18nProvider configClient={null} initialLocale="zh">
      <ConnectionsRegistrySection />
      <ConfirmHost />
    </I18nProvider>
  )
}

function toastText(): string {
  return $notifications
    .get()
    .map(toast => [toast.title, toast.message, toast.detail].join('\n'))
    .join('\n')
}

beforeEach(() => {
  $shellChoice.set(false)
  list.mockResolvedValue(registry)
  Object.defineProperty(window, 'hermesDesktop', {
    configurable: true,
    value: { connections: { list, test, updateAll } }
  })
})

afterEach(() => {
  cleanup()
  clearNotifications()
  vi.clearAllMocks()
})

describe('ConnectionsRegistrySection toasts name This device in the UI language', () => {
  it('titles the local row of Update all', async () => {
    updateAll.mockResolvedValue({
      ok: true,
      results: [
        { connectionId: 'local', kind: 'local', label: 'This device', ok: true },
        { connectionId: 'homelab', kind: 'remote', label: 'Homelab', ok: true }
      ]
    })
    mountInChinese()

    fireEvent.click(await screen.findByRole('button', { name: '更新所有实例' }))
    // Update all asks first (HADESK-57); the dialog lists the local machine in the UI language too.
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('本设备')).toBeTruthy()
    expect(within(dialog).queryByText('This device')).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: '更新所有实例' }))

    await waitFor(() => expect($notifications.get()).toHaveLength(2))
    expect($notifications.get().map(toast => toast.title)).toEqual(expect.arrayContaining(['本设备', 'Homelab']))
    expect(toastText()).not.toContain('This device')
  })

  it('names the local machine when its test fails without a reason', async () => {
    test.mockResolvedValue({ ok: false, reachable: false })
    mountInChinese()

    await screen.findByText('Homelab')
    fireEvent.click(screen.getAllByRole('button', { name: '测试' })[0])

    await waitFor(() => expect($notifications.get()).toHaveLength(1))
    expect(test).toHaveBeenCalledWith('local')
    const [toast] = $notifications.get()
    expect(toast.kind).toBe('error')
    // A toast whose message repeats its title shows that sentence once, as the message.
    expect(toast.title ?? toast.message).toBe('连接测试失败')
    expect(toastText()).toContain('本设备')
    expect(toastText()).not.toContain('This device')
  })
})
