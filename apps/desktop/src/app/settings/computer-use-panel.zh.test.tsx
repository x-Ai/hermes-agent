import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '@/i18n'
import type { ComputerUseStatus } from '@/types/hermes'

import { ComputerUsePanel } from './computer-use-panel'

const DRIVER_MESSAGE =
  '1 other copy of CuaDriver known to macOS; it can open or label permissions with one of them instead of /Applications/CuaDriver.app'

const STATUS: ComputerUseStatus = {
  platform: 'darwin',
  platform_supported: true,
  installed: true,
  version: 'cua-driver 0.52.0 (aarch64-macos)',
  ready: true,
  can_grant: true,
  checks: [
    { label: 'binary', status: 'ok', message: 'cua-driver 0.52.0 (aarch64-macos)' },
    { label: 'duplicate copies', status: 'warn', message: DRIVER_MESSAGE }
  ],
  accessibility: true,
  screen_recording: true,
  screen_recording_capturable: true,
  source: null,
  error: null
}

vi.mock('@/hermes', () => ({
  getActionStatus: vi.fn(),
  getComputerUseStatus: vi.fn(async () => STATUS),
  grantComputerUsePermissions: vi.fn()
}))

afterEach(cleanup)

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('ComputerUsePanel in Simplified Chinese', () => {
  it("shows a failing doctor check in Chinese instead of the driver's English", async () => {
    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <ComputerUsePanel />
      </I18nProvider>
    )

    const warning = await screen.findByText(/重复副本/)

    expect(warning.textContent).toContain('/Applications/CuaDriver.app')
    expect(warning.textContent).not.toContain('known to macOS')
    expect(screen.queryByText(/duplicate copies/)).toBeNull()
  })
})
