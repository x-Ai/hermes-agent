import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { I18nProvider } from '@/i18n'
import { tokenFamilies } from '@/lib/design-tokens'

import { ComponentsSection } from './components-section'
import { designSystemCopy } from './design-system-copy'
import { zhSourceText } from './source-text-zh'
import { TokensSection } from './tokens-section'

const { BUTTON_USE, FAVICON_WHY } = vi.hoisted(() => ({
  BUTTON_USE: 'Every action. Pick a variant and a size; never restyle one with className.',
  FAVICON_WHY: "Loads a site's favicon over the network; this page makes no network requests."
}))

vi.mock('./registry', () => ({
  GALLERY: [{ examples: [], group: 'actions', source: 'components/ui/button.tsx', title: 'Button', use: BUTTON_USE }],
  GALLERY_GROUPS: ['actions'],
  NOT_SHOWN: { favicon: FAVICON_WHY }
}))

// Read from disk: under vitest the page's `?raw` CSS imports come back empty.
const TOKENS = resolve(process.cwd(), 'src/app/redesign/tokens')

const families = tokenFamilies(
  Object.fromEntries(
    readdirSync(TOKENS)
      .filter(file => file.endsWith('.css'))
      .map(file => [file.slice(0, -4), readFileSync(resolve(TOKENS, file), 'utf8')])
  )
)

afterEach(cleanup)

// Its own file: I18nProvider initialLocale="zh" leaves the runtime locale set for later tests.
describe('design system source prose in Simplified Chinese', () => {
  it('shows each token file’s comment, a primitive’s use and a not-shown reason from the zh rows', () => {
    const copy = designSystemCopy('zh')
    const raw = families.find(family => family.file === 'raw')!

    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <TokensSection copy={copy} families={[raw]} />
        <ComponentsSection copy={copy} />
      </I18nProvider>
    )

    for (const english of [raw.about, BUTTON_USE, FAVICON_WHY]) {
      expect(screen.getByText(zhSourceText[english]), english).toBeTruthy()
      expect(screen.queryByText(english), english).toBeNull()
    }
  })
})
