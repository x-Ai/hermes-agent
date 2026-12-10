import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as LocalPreview from '@/lib/local-preview'
import type * as PreviewStore from '@/store/preview'

import { MarkdownTextContent } from './markdown-text'

const { normalizeOrLocalPreviewTarget, openPreview } = vi.hoisted(() => ({
  normalizeOrLocalPreviewTarget: vi.fn(),
  openPreview: vi.fn()
}))

vi.mock('@/lib/local-preview', async importOriginal => ({
  ...(await importOriginal<typeof LocalPreview>()),
  normalizeOrLocalPreviewTarget
}))

vi.mock('@/store/preview', async importOriginal => ({
  ...(await importOriginal<typeof PreviewStore>()),
  openPreview
}))

// Regression for #82140: a plain filesystem href in assistant markdown
// (`[report](/home/user/report.md)`) rendered as a bare dead anchor —
// file:// is blocked in the renderer, and on a remote gateway the path
// isn't on this disk at all. Such links must route through the preview
// pipeline (PreviewAttachment → normalizeOrLocalPreviewTarget), which
// resolves the path at VIEW time against the session's backend: local
// connections read the file directly, remote connections fetch it over the
// authenticated /api/fs bridge. Media-extension paths keep their inline
// player instead. A link that is its block's whole content is the file card;
// one inside a sentence is an inline reference that opens the same way.
describe('MarkdownLink filesystem hrefs', () => {
  afterEach(cleanup)

  it('routes an absolute file path link through the preview attachment', async () => {
    render(<MarkdownTextContent isRunning={false} text="[report](/home/user/report.md)" />)

    // PreviewAttachment paints the filename + an Open preview button —
    // that's the view-time door, not a dead <a>.
    await screen.findByText('report.md')
    expect(screen.getByRole('button', { name: 'Open preview' })).toBeTruthy()
    expect(document.querySelector('a[href="/home/user/report.md"]')).toBeNull()
  })

  // The card was a full-width block (a <div> inside the paragraph that holds the link). It is inline
  // content now, as wide as its name, so the paragraph stays valid HTML.
  it('draws a delivered file as inline content its paragraph can hold', async () => {
    const { container } = render(<MarkdownTextContent isRunning={false} text="[report](/home/user/report.md)" />)

    const name = await screen.findByText('report.md')

    expect(name.closest('p')).not.toBeNull()
    expect(container.querySelector('p div')).toBeNull()
  })

  it('routes file:// and ~/ links the same way', async () => {
    render(
      <MarkdownTextContent isRunning={false} text={'- [notes](file:///srv/data/notes.txt)\n- [todo](~/todo.md)'} />
    )

    await screen.findByText('notes.txt')
    await screen.findByText('todo.md')
    expect(screen.getAllByRole('button', { name: 'Open preview' })).toHaveLength(2)
  })

  it('routes angle-bracket file links whose path contains spaces', async () => {
    // CommonMark requires `<...>` destinations for paths with spaces; the
    // old FILE_LINK_RE charset `[^\)\s]*` couldn't match them, so the link
    // fell through to harden and rendered as "label [blocked]".
    render(<MarkdownTextContent isRunning={false} text={'[notes](<~/My Notes/todo with spaces.md>)'} />)

    await screen.findByText('todo with spaces.md')
    expect(screen.getByRole('button', { name: 'Open preview' })).toBeTruthy()
    expect(screen.queryByText(/blocked/)).toBeNull()
  })

  it('routes percent-encoded file links through the same preview pipeline', async () => {
    // Markdown renderers emit the href percent-encoded; the renderer keeps
    // the encoded form in the card label, and the electron side retries the
    // decoded on-disk path when the file is opened.
    render(<MarkdownTextContent isRunning={false} text={'[notes](~/My%20Notes/todo%20with%20spaces.md)'} />)

    await screen.findByText('todo%20with%20spaces.md')
    expect(screen.getByRole('button', { name: 'Open preview' })).toBeTruthy()
  })

  it('renders a media player for a media-extension path link', async () => {
    const { container } = render(<MarkdownTextContent isRunning={false} text="[clip](/tmp/demo.mp4)" />)

    await waitFor(() => expect(container.querySelector('video')).not.toBeNull())
    expect(container.querySelector('a[href="/tmp/demo.mp4"]')).toBeNull()
  })

  it('leaves anchors and relative links out of the preview pipeline', () => {
    render(
      <MarkdownTextContent
        isRunning={false}
        text={'[frag](#section-2) and [rel](docs/guide.md) and [site](https://example.com)'}
      />
    )

    // Fragment anchors survive untouched; relative links are NOT rewritten
    // (they keep Streamdown's pre-existing handling) — neither gains a
    // preview affordance.
    expect(screen.queryByRole('button', { name: 'Open preview' })).toBeNull()
    expect(document.querySelector('a[href="#section-2"]')).not.toBeNull()
  })
})

// A coding agent cites files mid-sentence; a full-width card per citation cut every such sentence
// (and list item, and table cell) into pieces and dropped the agent's own label and line number.
describe('file links inside prose', () => {
  const previousDesktop = window.hermesDesktop

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
    window.hermesDesktop = previousDesktop
  })

  it('stays one sentence: the agent’s words as an inline file reference, not a card', async () => {
    render(
      <MarkdownTextContent
        isRunning={false}
        text="[projector.go:1915](/repo/internal/projector.go) 中，冲突分支仍写入脏标题，同步更新 [report_test.go](/repo/report_test.go)。"
      />
    )

    const link = await screen.findByText('projector.go:1915')
    const sentence = link.closest('p')

    expect(link.closest('[data-file-ref-link]')).not.toBeNull()
    expect(sentence?.textContent).toContain('冲突分支仍写入脏标题')
    expect(sentence?.textContent).toContain('report_test.go')
    expect(screen.queryByRole('button', { name: 'Open preview' })).toBeNull()
  })

  it('opens the file through the preview pipeline on a click', async () => {
    const preview = { kind: 'file', label: 'projector.go', source: 'file:///repo/internal/projector.go' }

    window.hermesDesktop = {
      normalizePreviewTarget: vi.fn(async () => ({
        ...preview,
        path: '/repo/internal/projector.go',
        previewKind: 'text'
      }))
    } as never
    normalizeOrLocalPreviewTarget.mockResolvedValue(preview)
    render(
      <MarkdownTextContent
        isRunning={false}
        text="See [projector.go:1915](/repo/internal/projector.go) for the branch."
      />
    )

    fireEvent.click(await screen.findByText('projector.go:1915'))

    await waitFor(() => expect(openPreview).toHaveBeenCalledWith(preview))
    expect(normalizeOrLocalPreviewTarget.mock.calls[0][0]).toBe('/repo/internal/projector.go')
  })

  // A card squeezed into a column showed only its glyph and buttons: the file name and line were gone.
  it('cites a file as an inline reference in a table cell, even when the link is the whole cell', async () => {
    render(
      <MarkdownTextContent
        isRunning={false}
        text={
          '| ID | where | why |\n| --- | --- | --- |\n| S1-2 | [scheduler.go:300](/repo/scheduler.go) | see [b.go:12](/repo/b.go) for it |'
        }
      />
    )

    expect((await screen.findByText('scheduler.go:300')).closest('[data-file-ref-link]')).not.toBeNull()
    expect((await screen.findByText('b.go:12')).closest('[data-file-ref-link]')).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Open preview' })).toBeNull()
  })
})
