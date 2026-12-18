import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { $groupChats } from './group-chat'
import { useGroupWorkspaceDraft } from './group-workspace-settings'
import { translateBots } from './i18n-test-helper'
import type { GroupMember } from './types'

const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { useStore } = await import('@nanostores/react')
  const { pluginSdkMock } = await import('./group-test-utils')

  return { ...(await pluginSdkMock(host)), useValue: useStore }
})

vi.mock('./i18n', () => ({ useBots: () => translateBots }))

const alpha = { name: 'alpha' } as GroupMember

beforeEach(() => {
  $groupChats.set({})
})

describe('useGroupWorkspaceDraft', () => {
  it('picks up workspace and member folders that hydrate after settings opens without clobbering user edits', () => {
    const { result } = renderHook(() => useGroupWorkspaceDraft('Team', [alpha], true))

    expect(result.current.workspace).toBe('')
    expect(result.current.memberWorkspaces).toEqual({})

    // Room arrives while the dialog is already open.
    act(() => {
      $groupChats.set({
        Team: {
          log: [],
          memberWorkspaces: { alpha: '/srv/alpha' },
          sessions: {},
          watermarks: {},
          workspace: '/srv/room'
        } as never
      })
    })

    expect(result.current.workspace).toBe('/srv/room')
    expect(result.current.memberWorkspaces).toEqual({ alpha: '/srv/alpha' })

    // User edits the room folder; a later background room update must not overwrite it.
    act(() => {
      result.current.setWorkspace('/srv/edited')
    })
    act(() => {
      $groupChats.set({
        Team: {
          log: [],
          memberWorkspaces: { alpha: '/srv/alpha-2' },
          sessions: {},
          watermarks: {},
          workspace: '/srv/other'
        } as never
      })
    })

    expect(result.current.workspace).toBe('/srv/edited')
    expect(result.current.memberWorkspaces).toEqual({ alpha: '/srv/alpha-2' })
  })
})
