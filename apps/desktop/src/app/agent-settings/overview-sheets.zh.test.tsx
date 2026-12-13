import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { I18nProvider } from '@/i18n'
import { zh } from '@/i18n/zh'

import { NameColorSheet } from './overview-sheets'

vi.mock('@/store/portal-agent-avatar-sync', () => ({
  persistPortalAgentAppearance: vi.fn(async () => {}),
  syncProfileAvatarFromGateway: vi.fn(async () => {})
}))

afterEach(cleanup)

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
it('names the default profile and the artwork actions in the reader’s language', () => {
  render(
    <I18nProvider configClient={null} initialLocale="zh">
      <NameColorSheet
        onClose={() => {}}
        owner={{ connectionId: 'local', profile: 'default' }}
        profile={{
          has_env: false,
          is_default: true,
          model: null,
          name: 'default',
          path: '/t/default',
          provider: null,
          skill_count: 0
        }}
      />
    </I18nProvider>
  )

  const avatar = zh.portalUi.avatar

  expect(screen.getByText(zh.common.defaultName)).toBeTruthy()
  expect(screen.queryByText('default')).toBeNull()
  expect(screen.getByRole('button', { name: avatar.uploadPhoto })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: avatar.chooseArtwork }))
  expect(screen.getByRole('button', { name: avatar.done })).toBeTruthy()
})
