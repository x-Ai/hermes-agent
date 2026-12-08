import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { CatalogCard, type CatalogCardVariant } from './catalog-card'
import type { CatalogEntry } from './catalog-data'

const entry = {
  id: 'plugins:demo',
  name: 'demo',
  description: 'A demo plugin',
  overview: '',
  category: '',
  categoryLabel: '',
  source: 'community',
  author: '',
  identifier: 'demo',
  repo: '',
  sha: '',
  subdir: '',
  version: '',
  requiresHermes: '',
  tags: [],
  platforms: [],
  requirements: [],
  tools: [],
  hooks: [],
  sourceUrl: null,
  docsUrl: null,
  imageUrl: null
} as unknown as CatalogEntry

afterEach(cleanup)

// No author, or one that only repeats the badge in another case: the source is named once either way.
it.each([
  ['default', ''],
  ['compact', ''],
  ['default', 'community'],
  ['compact', 'Community']
] as const)('a %s card with author %j names its source once, on the badge', (variant, author) => {
  render(
    <CatalogCard
      accentIndex={0}
      action={null}
      entry={{ ...entry, author }}
      onCategory={() => {}}
      onOpen={() => {}}
      onSearch={() => {}}
      onTag={() => {}}
      variant={variant}
    />
  )

  expect(screen.getAllByText(/^community$/i)).toHaveLength(1)
})

it('a card whose author is a real publisher keeps the author line beside the source badge', () => {
  render(
    <CatalogCard
      accentIndex={0}
      action={null}
      entry={{ ...entry, author: 'Jane Doe' }}
      onCategory={() => {}}
      onOpen={() => {}}
      onSearch={() => {}}
      onTag={() => {}}
    />
  )

  expect(screen.getAllByText('Jane Doe')).toHaveLength(1)
  expect(screen.getAllByText('Community')).toHaveLength(1)
})

const toolsetEntry: CatalogEntry = {
  id: 'browser',
  name: 'Browser',
  description: 'Drive the browser.',
  overview: 'Drive the browser.',
  category: 'work',
  categoryLabel: 'work',
  source: '4 tools',
  author: '4 tools',
  identifier: 'browser',
  repo: '',
  sha: '',
  subdir: '',
  version: '',
  requiresHermes: '',
  tags: [],
  platforms: [],
  requirements: [],
  tools: [],
  hooks: [],
  sourceUrl: null,
  docsUrl: null,
  imageUrl: null,
  stars: null,
  search: '',
  searchNames: [],
  searchMetadata: ''
}

function renderCard(variant: CatalogCardVariant) {
  const onOpen = vi.fn()
  const onToggle = vi.fn()
  render(
    <CatalogCard
      accentIndex={0}
      action={<button aria-label="Turn Browser toolset on" onClick={onToggle} role="switch" type="button" />}
      entry={toolsetEntry}
      onCategory={vi.fn()}
      onOpen={onOpen}
      onSearch={vi.fn()}
      onTag={vi.fn()}
      variant={variant}
    />
  )

  return { onOpen, onToggle }
}

// The title button's ::after stretches over the whole card so any empty spot
// opens the detail. In the topline variants (the Tools tab's feature row and
// lists) the action slot is rendered BEFORE that button, so without an explicit
// layer the overlay painted over the switch and every click opened the dialog
// instead of toggling the toolset.
describe('CatalogCard action slot', () => {
  it.each(['compact', 'horizontal', 'showcase'] as const)(
    '%s keeps the action above the title overlay, inside the card stacking context',
    variant => {
      renderCard(variant)
      const slot = screen.getByRole('switch').parentElement!

      expect(slot.className.split(' ')).toEqual(expect.arrayContaining(['relative', 'z-10']))
      expect(slot.closest('[data-catalog-card]')!.className.split(' ')).toContain('isolate')
    }
  )

  it('a click on the action never opens the detail', () => {
    const { onOpen, onToggle } = renderCard('compact')
    fireEvent.click(screen.getByRole('switch'))

    expect(onToggle).toHaveBeenCalledOnce()
    expect(onOpen).not.toHaveBeenCalled()
  })
})
