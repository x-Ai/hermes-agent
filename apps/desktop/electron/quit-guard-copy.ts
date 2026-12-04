/**
 * The quit confirmation's copy (quit-guard.ts) in the language the renderer announces over
 * `hermes:app-locale` (app-locale.ts). The dialog is a native message box, so the React catalogs
 * never reach it; a language without a table falls back to English, which stays byte-identical to
 * the former literals. Each table words "chat", "agent" and "gateway" the way its renderer overlay
 * does (对话 / 聊天 / チャット / чат / المحادثة), and Quit the way that language's macOS menus do.
 */
import { resolveAppMenuLocale } from './app-menu-copy'

export type QuitGuardLocale = 'ar' | 'en' | 'ja' | 'ru' | 'zh' | 'zh-hant'

export interface QuitGuardCopy {
  /** The headline for `count` running chats. */
  working: (count: number) => string
  /** The list line standing for `count` running chats past the listed titles (the caller adds the bullet). */
  more: (count: number) => string
  /** The app owns the backend: quitting stops the turn. */
  ownedDetail: string
  /** The backend outlives the app (local gateway, remote URL, cloud). */
  attachedDetail: string
  /** [cancel, confirm] when quitting stops the turn. */
  ownedButtons: readonly [string, string]
  /** [cancel, confirm] when the turn keeps running elsewhere. */
  attachedButtons: readonly [string, string]
}

const RU_PLURAL = new Intl.PluralRules('ru')
const AR_PLURAL = new Intl.PluralRules('ar')

// Arabic counted nouns: 1 and 2 are words of their own, 3-10 take the plural, 11 and up the singular.
const AR_CHATS: Record<string, (count: number) => string> = {
  one: () => 'محادثة واحدة',
  two: () => 'محادثتين',
  few: count => `${count} محادثات`
}

const AR_MORE: Record<string, (count: number) => string> = {
  one: () => 'ومحادثة أخرى',
  two: () => 'ومحادثتان أخريان',
  few: count => `و${count} محادثات أخرى`
}

export const QUIT_GUARD_COPY: Record<QuitGuardLocale, QuitGuardCopy> = {
  en: {
    working: count =>
      count === 1 ? 'Hermes is still working on 1 chat.' : `Hermes is still working on ${count} chats.`,
    more: count => `${count} more`,
    ownedDetail: 'Quitting stops the agent mid-turn. Any work it has not finished writing is lost.',
    attachedDetail:
      'The agent keeps running on the gateway. Quitting only closes Hermes on this computer; reconnect later to see the results.',
    ownedButtons: ['Keep Running', 'Quit Anyway'],
    attachedButtons: ['Cancel', 'Quit']
  },
  zh: {
    working: count => `Hermes 仍在处理 ${count} 个对话`,
    more: count => `还有 ${count} 个`,
    ownedDetail: '退出会让智能体在本轮进行中停止，尚未写完的工作将会丢失',
    attachedDetail: '智能体会继续在网关上运行，退出只会关闭这台电脑上的 Hermes，稍后重新连接即可查看结果',
    ownedButtons: ['继续运行', '仍然退出'],
    attachedButtons: ['取消', '退出']
  },
  'zh-hant': {
    working: count => `Hermes 仍在處理 ${count} 個聊天。`,
    more: count => `還有 ${count} 個`,
    ownedDetail: '結束會讓代理程式在回合進行中停止，尚未寫完的工作將會遺失。',
    attachedDetail: '代理程式會繼續在閘道上執行。結束只會關閉這台電腦上的 Hermes；稍後重新連線即可查看結果。',
    ownedButtons: ['繼續執行', '仍要結束'],
    attachedButtons: ['取消', '結束']
  },
  ja: {
    working: count => `Hermes はまだ ${count} 件のチャットを処理しています。`,
    more: count => `ほか ${count} 件`,
    ownedDetail: '終了すると、エージェントはターンの途中で停止します。書き込みが終わっていない作業は失われます。',
    attachedDetail:
      'エージェントはゲートウェイ上で実行を続けます。終了しても、このコンピュータの Hermes が閉じるだけです。後で再接続すると結果を確認できます。',
    ownedButtons: ['実行を続ける', 'このまま終了'],
    attachedButtons: ['キャンセル', '終了']
  },
  ru: {
    working: count => `Hermes ещё работает над ${count} ${RU_PLURAL.select(count) === 'one' ? 'чатом' : 'чатами'}.`,
    more: count => `ещё ${count}`,
    ownedDetail: 'Выход остановит агента посреди хода. Всё, что он не успел записать, будет потеряно.',
    attachedDetail:
      'Агент продолжит работать на шлюзе. Выход закроет Hermes только на этом компьютере; подключитесь позже, чтобы увидеть результаты.',
    ownedButtons: ['Продолжить работу', 'Всё равно выйти'],
    attachedButtons: ['Отмена', 'Выйти']
  },
  ar: {
    working: count => `لا يزال Hermes يعمل على ${(AR_CHATS[AR_PLURAL.select(count)] ?? (n => `${n} محادثة`))(count)}.`,
    more: count => (AR_MORE[AR_PLURAL.select(count)] ?? (n => `و${n} محادثة أخرى`))(count),
    ownedDetail: 'سيؤدي الإنهاء إلى إيقاف الوكيل في منتصف الدور، وسيُفقد أي عمل لم ينتهِ من كتابته.',
    attachedDetail:
      'يواصل الوكيل العمل على البوابة. الإنهاء يغلق Hermes على هذا الحاسوب فقط؛ أعد الاتصال لاحقًا لرؤية النتائج.',
    ownedButtons: ['متابعة التشغيل', 'الإنهاء على أي حال'],
    attachedButtons: ['إلغاء', 'إنهاء']
  }
}

/** The renderer's locale id (`zh-Hant`, `ja`, `ru-RU`, …) → the table that serves it. */
export function resolveQuitGuardLocale(id: unknown): QuitGuardLocale {
  const tag = typeof id === 'string' ? id.trim().toLowerCase() : ''

  if (tag.startsWith('zh')) {
    return resolveAppMenuLocale(tag) === 'zh-hant' ? 'zh-hant' : 'zh'
  }

  const language = tag.split('-')[0]

  return Object.hasOwn(QUIT_GUARD_COPY, language) ? (language as QuitGuardLocale) : 'en'
}

export function quitGuardCopy(id: unknown): QuitGuardCopy {
  return QUIT_GUARD_COPY[resolveQuitGuardLocale(id)]
}
