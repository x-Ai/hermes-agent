import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { I18nProvider } from '@/i18n'

import { ProfileRoutesEditor } from './profile-routes'

afterEach(cleanup)

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('ProfileRoutesEditor in Simplified Chinese', () => {
  it('names the default profile in the UI language and keeps user-named profiles as typed', () => {
    const view = render(
      <I18nProvider configClient={null} initialLocale="zh">
        <ProfileRoutesEditor
          profiles={['default', 'work']}
          routes={{ default: null, profiles: [{ description: '', name: 'default' }] }}
          scope="work"
        />
      </I18nProvider>
    )

    expect(screen.getByText('默认')).toBeTruthy()
    expect(screen.getByText('work')).toBeTruthy()
    expect(screen.queryByText('default')).toBeNull()
    // The checkbox still targets the profile's real name.
    expect(view.container.querySelector('#delegation-profile-default')).toBeTruthy()
  })
})
