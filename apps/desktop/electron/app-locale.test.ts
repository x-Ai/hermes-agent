import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { createAppLocaleStore, resolveMainCopyLocale } from './app-locale'

const dirs: string[] = []

function store(osLocale = 'en-US') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-locale-'))
  const file = path.join(dir, 'nested', 'app-locale.json')
  const log = vi.fn()
  dirs.push(dir)

  return {
    file,
    log,
    make: () => createAppLocaleStore({ file, log, osLocale: () => osLocale, write: fs.writeFileSync })
  }
}

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { force: true, recursive: true })
  }
})

describe('app locale store', () => {
  it('starts from the OS locale and keeps the exact id the renderer announces across launches', () => {
    const { file, make } = store('ja-JP')
    const first = make()

    expect(first.current()).toBe('ja-JP')
    expect(first.announce('ru')).toBe(true)
    expect(first.current()).toBe('ru')
    expect(first.announce('ru')).toBe(false)
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual({ locale: 'ru' })
    expect(make().current()).toBe('ru')
  })

  it("reads an older build's menu-table id and ignores a malformed announcement", () => {
    const { file, make } = store()

    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, JSON.stringify({ locale: 'zh-hant' }))

    const locale = make()

    expect(locale.current()).toBe('zh-hant')
    expect(locale.announce('<script>')).toBe(false)
    expect(locale.announce(42)).toBe(false)
    expect(locale.current()).toBe('zh-hant')
  })

  it('still switches when the file cannot be written, and says why', () => {
    const { file, log } = store()

    const locale = createAppLocaleStore({
      file,
      log,
      osLocale: () => 'en-US',
      write: () => {
        throw new Error('disk full')
      }
    })

    expect(locale.announce('zh')).toBe(true)
    expect(locale.current()).toBe('zh')
    expect(log).toHaveBeenCalledWith('[menu] locale persist failed: disk full')
  })
})

describe('main-process dialog locale', () => {
  it('serves each renderer locale id from its table and everything else in English', () => {
    expect(resolveMainCopyLocale('zh')).toBe('zh')
    expect(resolveMainCopyLocale('zh-CN')).toBe('zh')
    expect(resolveMainCopyLocale('zh-Hant')).toBe('zh-hant')
    expect(resolveMainCopyLocale('zh-TW')).toBe('zh-hant')
    expect(resolveMainCopyLocale('ja-JP')).toBe('ja')
    expect(resolveMainCopyLocale('ru')).toBe('ru')
    expect(resolveMainCopyLocale('ar')).toBe('ar')
    expect(resolveMainCopyLocale('de')).toBe('en')
    expect(resolveMainCopyLocale(undefined)).toBe('en')
  })
})
