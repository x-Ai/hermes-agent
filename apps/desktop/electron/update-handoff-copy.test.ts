import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { describe, expect, it } from 'vitest'

import type { MainCopyLocale } from './app-locale'
import { handoffResultPath } from './handoff-result'
import { localizeUpdaterMessage, UPDATE_HANDOFF_COPY } from './update-handoff-copy'
import { reportHandoffResult } from './update-handoff-report'

const TRANSLATED = (Object.keys(UPDATE_HANDOFF_COPY) as MainCopyLocale[]).filter(locale => locale !== 'en')

// Words only the updater's English prose carries: commands, step ids and paths are kept as they are.
const ENGLISH_PROSE = /\b(?:the|was|but|and|could|not|Run|Reopen|Also|again|terminal|manually)\b/i

const SCREENSHOT_MESSAGE =
  'Hermes was updated, but some follow-up steps did not finish (gateway_restart). The next launch or hermes update ' +
  'retries them; the update log has the details. Run hermes gateway restart to move the messaging gateway onto the new code now.'

// The manual messages posix.sh and windows.ps1 write today, with their variable parts filled in.
const UPDATER_MESSAGES = [
  SCREENSHOT_MESSAGE,
  'Hermes was updated, but the update hand-off was interrupted by TERM before its remaining steps finished. The next launch or hermes update finishes them.',
  'Hermes was updated, but the new app could not be staged; the previous app was kept. Run the update again.',
  "Hermes was updated, but the new app could not replace the old one; the previous app was kept. Run the update again. Update complete, but the rebuilt app can't relaunch itself (its sandbox helper needs root ownership). Reopen Hermes to finish.",
  'Hermes was updated, but the new app could not be installed; the previous app was restored. Run the update again. Hermes also could not reopen itself - open it manually.',
  'Hermes was updated, but installing the new app failed and the previous app could not be restored. Reinstall Hermes (the rebuilt app is at /tmp/hermes (1)/Hermes.app).',
  'Hermes was updated, but the Desktop app could not be rebuilt, so it still runs its old build. Run hermes desktop --force-build in a terminal to rebuild it; the update log has the build error. Follow-up steps still owed: gateway_restart maintenance. Run hermes gateway restart to move the messaging gateway onto the new code now.',
  'Hermes was updated, but one step is left for you: your local source changes may still be parked in git stash. Run hermes update in a terminal for the exact commands.',
  'Hermes was updated, but its post-update steps were interrupted. The next launch or hermes update finishes them.',
  'Hermes was updated, but hermes update exited with code 3 afterwards. Run hermes update in a terminal to finish any remaining steps.',
  'Hermes was updated, but the Desktop app rebuild failed - you are running the previous app build. Run hermes desktop --force-build from a terminal to retry.',
  'Backend updated, but the desktop app package (AppImage/deb/rpm) was not changed. Update or reinstall it to match.',
  'Update complete. Reopen Hermes to finish (it could not restart itself).',
  "Hermes was updated, but its post-update steps (gateway resume) were interrupted. Run 'hermes update' again to finish them. Also, 'hermes update' exited with code 1 afterwards. Run 'hermes update' in a terminal to finish any remaining steps.",
  "Hermes was updated, but the Desktop app rebuild failed, so you may still be running the previous build. Run 'hermes desktop --force-build' in a terminal to retry. Also, some follow-up steps did not finish (gateway_restart, maintenance). The next launch or 'hermes update' retries them; the update log has the details. Run 'hermes gateway restart' to move the messaging gateway onto the new code now.",
  'Hermes was updated, but the Desktop app could not be replaced because SogouCloud.exe (pid 4242) is using its folder. It is not part of Hermes, so it was left running. Close it and update again, or choose to close it below.',
  'Hermes was updated, but the Desktop app could not be replaced because AVHelper.exe (pid 5151) is using its folder. It is not part of Hermes, so it was left running. Close it yourself (Task Manager) and update again.',
  "Hermes was updated, but the new Desktop build could not be verified. Nothing was removed. If Hermes does not start normally, run 'hermes desktop --force-build' in a terminal to rebuild it. Also, it could not restart every messaging gateway. Run `hermes gateway start --all` in a terminal.",
  "Hermes was updated, but a post-update step failed unexpectedly. Run 'hermes update' again to finish it. Also, a follow-up step's processes could not be stopped, so Hermes was not reopened. Reopen Hermes once they finish, or restart Windows first."
]

const sample = (needle: string) => UPDATER_MESSAGES.find(message => message.includes(needle))!

function writeManualResult(home: string, message: string) {
  const finished_at = Math.floor(Date.now() / 1000)

  fs.writeFileSync(
    handoffResultPath(home),
    JSON.stringify({
      ok: true,
      exit_code: 0,
      manual: true,
      message,
      branch: 'main',
      started_at: finished_at - 60,
      finished_at
    })
  )
}

function manualDialog(locale: string | undefined) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-copy-'))
  const boxes: any[] = []

  writeManualResult(home, SCREENSHOT_MESSAGE)

  try {
    reportHandoffResult({
      hermesHome: home,
      expectedStartedAt: null,
      expectedRunId: null,
      log: () => undefined,
      dialog: {
        showMessageBox: async (options: any) => {
          boxes.push(options)

          return { response: 0, checkboxChecked: false }
        }
      },
      shell: { showItemInFolder: () => undefined },
      openUpdates: () => undefined,
      locale
    })
  } finally {
    fs.rmSync(home, { recursive: true, force: true })
  }

  return boxes
}

describe('update hand-off report copy', () => {
  it('shows the manual-step dialog in the renderer language, with 确定 as its button', () => {
    const [zh] = manualDialog('zh-CN')

    expect(zh.message).toBe('更新已完成，但还需要一步')
    expect(zh.detail).toBe(
      'Hermes 已更新，但部分后续步骤未完成（gateway_restart），下次启动或运行 hermes update 时会重试，详情见更新日志，' +
        '运行 hermes gateway restart 可立即让消息网关切换到新代码'
    )
    expect(zh.buttons).toEqual(['确定'])
    expect(manualDialog('zh-TW')[0].buttons).toEqual(['確定'])

    const [en] = manualDialog(undefined)

    expect(en.message).toBe('The update finished, but needs one more step')
    expect(en.detail).toBe(SCREENSHOT_MESSAGE)
    expect(en.buttons).toEqual(['OK'])
  })

  it('translates every updater message it knows, leaving no English prose', () => {
    for (const locale of TRANSLATED) {
      for (const message of UPDATER_MESSAGES) {
        const translated = localizeUpdaterMessage(message, locale)

        expect({ locale, message, english: ENGLISH_PROSE.test(translated) }).toEqual({
          locale,
          message,
          english: false
        })
      }
    }
  })

  it('keeps commands, step ids, paths and program names as the updater wrote them', () => {
    const zh = (message: string) => localizeUpdaterMessage(message, 'zh')

    expect(zh(sample('rebuilt app is at'))).toContain('/tmp/hermes (1)/Hermes.app')
    expect(zh(sample('still owed'))).toContain('仍待完成的后续步骤：gateway_restart maintenance')
    expect(zh(sample('(gateway_restart, maintenance)'))).toContain('（gateway_restart, maintenance）')
    expect(zh(sample('SogouCloud.exe'))).toContain('SogouCloud.exe (pid 4242)')
    expect(localizeUpdaterMessage(sample('AVHelper.exe'), 'ja')).toContain('AVHelper.exe (pid 5151)')
  })

  it('joins windows.ps1 follow-up clauses the way each language reads', () => {
    const message = sample('could not be verified')

    expect(localizeUpdaterMessage(message, 'zh')).toBe(
      'Hermes 已更新，但无法验证新的桌面构建，没有删除任何内容，如果 Hermes 无法正常启动，请在终端运行 hermes desktop --force-build 重新构建，' +
        '此外无法重启所有消息网关，请在终端运行 hermes gateway start --all'
    )
    expect(localizeUpdaterMessage(message, 'ja')).toContain(
      '再ビルドしてください。また、すべてのメッセージングゲートウェイ'
    )
  })

  it('leaves a message whole English when any of it is new to the table', () => {
    const reworded = `${SCREENSHOT_MESSAGE} Something upstream added.`

    expect(localizeUpdaterMessage(reworded, 'zh')).toBe(reworded)
    expect(localizeUpdaterMessage('Hermes was updated, but ', 'zh')).toBe('Hermes was updated, but ')
    expect(localizeUpdaterMessage('', 'zh')).toBe('')
    expect(localizeUpdaterMessage(SCREENSHOT_MESSAGE, 'de')).toBe(SCREENSHOT_MESSAGE)
  })

  it('writes Simplified Chinese with no 。', () => {
    const copy = UPDATE_HANDOFF_COPY.zh
    const holders = copy.holders
    const prose = [
      copy.warningsRetry,
      copy.failedDetail,
      copy.stops.downgrade_refused.detail,
      holders.closeYourself,
      holders.actionClosable,
      holders.actionManual,
      holders.detail('x', 'y', 'z'),
      ...UPDATER_MESSAGES.map(message => localizeUpdaterMessage(message, 'zh'))
    ]

    expect(prose.filter(text => text.includes('。'))).toEqual([])
  })
})

// The real posix.sh against a stand-in `hermes`: a rewording upstream lands fails here, not as an
// English dialog under a translated headline.
const FAKE_HERMES = `#!/usr/bin/env bash
case "$*" in *--help*) echo "--keep-stash"; exit 0 ;; esac
case " $* " in *" update "*) printf '%s\\n' "\${HERMES_TEST_UPDATE_OUTPUT:-}" ;; esac
exit 0
`

async function posixManualMessage(updateOutput: string): Promise<string> {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-copy-posix-'))
  const installRoot = path.join(home, 'hermes-agent')
  const hermes = path.join(installRoot, 'venv', 'bin', 'hermes')
  const script = path.resolve(__dirname, '../../../scripts/desktop-update/posix.sh')

  fs.mkdirSync(path.dirname(hermes), { recursive: true })
  fs.writeFileSync(hermes, FAKE_HERMES, { mode: 0o755 })

  try {
    const run = spawnSync('/bin/bash', [script, '--install-root', installRoot, '--no-ui'], {
      env: { ...process.env, HERMES_HOME: home, TMPDIR: home, HERMES_TEST_UPDATE_OUTPUT: updateOutput },
      timeout: 60_000
    })

    expect(run.status).toBe(0)

    const resultFile = handoffResultPath(home)
    const deadline = Date.now() + 45_000

    while (!fs.existsSync(resultFile) && Date.now() < deadline) {
      await sleep(100)
    }

    const result = JSON.parse(fs.readFileSync(resultFile, 'utf8'))

    expect(result.manual).toBe(true)

    return result.message
  } finally {
    fs.rmSync(home, { recursive: true, force: true })
  }
}

describe.skipIf(!fs.existsSync('/bin/bash') || !fs.existsSync('/usr/bin/python3'))(
  'update hand-off copy against the real posix.sh',
  () => {
    it.each([
      ['an owed gateway restart', "  ⚠ Update follow-up 'gateway_restart' did not finish: old code still serving"],
      ['another owed step', "  ⚠ Update follow-up 'maintenance' did not finish: interrupted"],
      [
        'an owed Desktop build with an owed gateway restart',
        "  Desktop app build owed: feature dependencies\n  ⚠ Update follow-up 'gateway_restart' did not finish: old code still serving"
      ]
    ])(
      'translates the manual message for %s',
      async (_case, updateOutput) => {
        const message = await posixManualMessage(updateOutput)

        for (const locale of TRANSLATED) {
          const translated = localizeUpdaterMessage(message, locale)

          expect({ locale, message, english: ENGLISH_PROSE.test(translated) }).toEqual({
            locale,
            message,
            english: false
          })
        }
      },
      60_000
    )
  }
)
