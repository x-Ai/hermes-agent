import { fileURLToPath } from 'node:url'

import { type Browser, chromium, expect, type Page, test } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'

// A bot's Markdown table in a Bot Mode group room, laid out by a real browser (jsdom has no layout).
// The room body wraps anywhere, so before this the table squeezed its ID column until `S1-2` split
// in two, a cell holding one file link drew a card with no room for its file name, and prose's
// table margins left an empty band inside the table's border.
const desktopRoot = fileURLToPath(new URL('../..', import.meta.url))
const ROUTE = '/room-markdown-table-test'
let server: ViteDevServer
let browser: Browser
let page: Page

test.beforeAll(async () => {
  server = await createServer({
    cacheDir: `${desktopRoot}/node_modules/.cache/room-markdown-table`,
    configFile: `${desktopRoot}/vite.config.ts`,
    root: desktopRoot,
    server: { host: '127.0.0.1', port: 0, strictPort: false },
    plugins: [
      {
        name: 'room-markdown-table-fixture',
        configureServer(vite) {
          vite.middlewares.use(ROUTE, async (_request, response, next) => {
            try {
              response.setHeader('Content-Type', 'text/html')
              response.end(
                await vite.transformIndexHtml(
                  ROUTE,
                  `<!doctype html>
<html lang="zh-CN" data-hermes-desktop-host="browser" style="height:100%">
<head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;height:100%"><div id="root" style="height:100%"></div>
<script type="module" src="/src/test/room-markdown-table.fixture.tsx"></script></body></html>`
                )
              )
            } catch (error) {
              next(error)
            }
          })
        }
      }
    ]
  })
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.HERMES_E2E_CHROMIUM || undefined })
  page = await browser.newPage({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' })
  await page.goto(`${server.resolvedUrls!.local[0]}${ROUTE.slice(1)}`)
  await expect(page.locator('tbody tr')).toHaveCount(4)
})

test.afterAll(async () => {
  await browser?.close()
  await server?.close()
})

test('a one-link cell cites the file inline, in the agent’s words, not as a card', async () => {
  const table = page.locator('[data-room-message] table')

  await expect(table.getByRole('button')).toHaveCount(0)
  await expect(table.locator('tbody tr').nth(1).locator('td').nth(1)).toHaveText('scheduler.go:300-360')
  await expect(table.locator('[data-file-ref-link]')).toHaveCount(6)
})

test('each ID cell stays on one line', async () => {
  const lines = await page.locator('tbody td:first-child').evaluateAll(cells =>
    cells.map(cell => {
      const range = document.createRange()
      range.selectNodeContents(cell)

      return [cell.textContent, new Set(Array.from(range.getClientRects(), rect => Math.round(rect.top))).size]
    })
  )

  expect(lines).toEqual([
    ['S1-1', 1],
    ['S1-2', 1],
    ['S1-3', 1],
    ['S2-2', 1]
  ])
})

test('a file glyph shares its line with the start of its label', async () => {
  const offsets = await page.locator('td [data-file-ref-link]').evaluateAll(links =>
    links.map(link => {
      const glyph = link.querySelector('svg')!.getBoundingClientRect()
      const label = document.createRange()
      const text = document.createTreeWalker(link, NodeFilter.SHOW_TEXT).nextNode()!

      label.setStart(text, 0)
      label.setEnd(text, 1)
      const first = label.getBoundingClientRect()

      return glyph.top >= first.top - 2 && glyph.bottom <= first.bottom + 2
    })
  )

  expect(offsets).toEqual(Array(6).fill(true))
})

test('the table sits flush in its bordered box', async () => {
  const gaps = await page.locator('.aui-md-table').evaluate(box => {
    const frame = box.getBoundingClientRect()
    const table = box.querySelector('table')!.getBoundingClientRect()

    return [Math.round(table.top - frame.top), Math.round(frame.bottom - table.bottom)]
  })

  // The 1px border, and nothing else.
  expect(gaps).toEqual([1, 1])
})
