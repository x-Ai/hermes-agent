/**
 * Copy of a group chat's discussion caps (`group-limits-field.tsx`): the two
 * fields New group chat and Group settings show, their hint, and the notice
 * for a gateway that cannot keep a room's own caps; plus the line under a
 * message the room log cut to its per-message cap (`group-chat-view.tsx`).
 * Composed into
 * `groupCreateCopy` (`i18n_group_create.ts`), and for French, German and
 * Spanish into the group surface (`i18n_locales.ts`), so the keys reach
 * components as `b.group.*` without touching upstream's `group:` block. The
 * terms follow the activity feed's "stopped at the round/message cap" line
 * (`activityCapped`) in each language.
 */

// A type alias, not an interface: `BotsMessages` must stay assignable to the
// SDK's index-signature `PluginMessages`, which an interface member breaks.
export type GroupLimitsCopy = {
  limitsLabel: string
  limitsRounds: string
  limitsMessages: string
  limitsTurnTimeout: string
  /** Under the fields; explains what the round and message caps control. */
  limitsHint: string
  /** Under the fields when turn timeout is shown; explains the per-turn timeout (0 = unlimited). */
  limitsTurnTimeoutHint: string
  /** A hosted room's gateway refused nothing but cannot keep the caps asked at creation. */
  limitsUnsupported: string
  /** Under a message whose stored text was cut; the member saw the same excerpt. */
  messageTruncated: string
}

const en: GroupLimitsCopy = {
  limitsLabel: 'Discussion limits',
  limitsRounds: 'Round cap',
  limitsMessages: 'Message cap',
  limitsTurnTimeout: 'Turn timeout (min)',
  limitsHint:
    'After each message you send, the bots talk for at most this many rounds and messages, then wait for you.',
  limitsTurnTimeoutHint: 'Maximum time one member may run per turn. Set to 0 for no limit.',
  limitsUnsupported:
    "This group chat's gateway can't keep discussion limits of its own, so it uses the gateway's. Update Hermes on that computer to set them per group chat.",
  messageTruncated: 'Message truncated: a group chat keeps only the start of a long message.'
}

const ja: GroupLimitsCopy = {
  limitsLabel: '会話の上限',
  limitsRounds: 'ラウンド数の上限',
  limitsMessages: 'メッセージ数の上限',
  limitsTurnTimeout: 'ターンのタイムアウト（分）',
  limitsHint:
    'メッセージを1件送るたびに、ボットはこのラウンド数とメッセージ数まで話し合い、その後はあなたの返信を待ちます',
  limitsTurnTimeoutHint: '1 ターンあたりのメンバーの最大実行時間です。0 にすると無制限になります',
  limitsUnsupported:
    'このグループチャットのゲートウェイは個別の会話の上限に対応していないため、ゲートウェイの上限を使います。そのコンピューターで Hermes を更新すると、グループチャットごとに設定できます',
  messageTruncated: 'メッセージは途中で省略されています。グループチャットには長いメッセージの冒頭だけが残ります'
}

const zh: GroupLimitsCopy = {
  limitsLabel: '讨论上限',
  limitsRounds: '轮次上限',
  limitsMessages: '消息上限',
  limitsTurnTimeout: '回合超时（分钟）',
  limitsHint: '你每发一条消息，机器人最多讨论这么多轮、发这么多条消息，然后停下等你回复',
  limitsTurnTimeoutHint: '单个成员每回合最多运行这么久，填 0 不限制',
  limitsUnsupported:
    '这个群聊所在的网关不支持单独设置讨论上限，将沿用网关的上限；在那台电脑上更新 Hermes 后即可按群聊设置',
  messageTruncated: '消息已截断，群聊只保留长消息的开头部分'
}

const zhHant: GroupLimitsCopy = {
  limitsLabel: '討論上限',
  limitsRounds: '回合上限',
  limitsMessages: '訊息上限',
  limitsTurnTimeout: '回合逾時（分鐘）',
  limitsHint: '你每傳送一則訊息，機器人最多討論這麼多回合、發出這麼多則訊息，然後停下來等你回覆',
  limitsTurnTimeoutHint: '單一成員每回合最多執行這麼久，填 0 表示不限制',
  limitsUnsupported:
    '這個群組聊天所在的閘道不支援個別設定討論上限，將沿用閘道的上限；在那台電腦上更新 Hermes 後即可為每個群組聊天設定',
  messageTruncated: '訊息已截斷，群組聊天只保留長訊息的開頭部分'
}

const ru: GroupLimitsCopy = {
  limitsLabel: 'Лимиты обсуждения',
  limitsRounds: 'Лимит раундов',
  limitsMessages: 'Лимит сообщений',
  limitsTurnTimeout: 'Лимит времени хода (мин)',
  limitsHint:
    'После каждого вашего сообщения боты обсуждают не больше этого числа раундов и сообщений, а затем ждут вашего ответа.',
  limitsTurnTimeoutHint: 'Максимальное время работы одного участника за ход. Укажите 0, чтобы снять ограничение.',
  limitsUnsupported:
    'Шлюз этого группового чата не поддерживает собственные лимиты обсуждения, поэтому действуют лимиты шлюза. Обновите Hermes на том компьютере, чтобы задавать их для каждого группового чата.',
  messageTruncated: 'Сообщение обрезано: групповой чат хранит только начало длинного сообщения.'
}

const ar: GroupLimitsCopy = {
  limitsLabel: 'حدود النقاش',
  limitsRounds: 'حد الجولات',
  limitsMessages: 'حد الرسائل',
  limitsTurnTimeout: 'مهلة الدور (بالدقائق)',
  limitsHint: 'بعد كل رسالة ترسلها، تتناقش الروبوتات بحد أقصى هذا العدد من الجولات والرسائل، ثم تنتظر ردك.',
  limitsTurnTimeoutHint: 'الحد الأقصى لمدة تشغيل العضو الواحد في كل دور. اضبطه على 0 لإلغاء الحد.',
  limitsUnsupported:
    'بوابة محادثة المجموعة هذه لا تدعم حدود نقاش خاصة بها، لذا تُستخدم حدود البوابة. حدّث Hermes على ذلك الكمبيوتر لتعيينها لكل محادثة مجموعة.',
  messageTruncated: 'تم اقتطاع الرسالة: تحتفظ محادثة المجموعة ببداية الرسالة الطويلة فقط.'
}

const fr: GroupLimitsCopy = {
  limitsLabel: 'Limites de la discussion',
  limitsRounds: 'Limite de cycles',
  limitsMessages: 'Limite de messages',
  limitsTurnTimeout: 'Délai par tour (min)',
  limitsHint:
    'Après chaque message que vous envoyez, les bots échangent pendant au plus ce nombre de cycles et de messages, puis attendent votre réponse.',
  limitsTurnTimeoutHint: 'Durée maximale d’exécution d’un membre par tour. Indiquez 0 pour ne pas fixer de limite.',
  limitsUnsupported:
    'La passerelle de cette discussion de groupe ne gère pas de limites propres à chaque discussion de groupe ; ce sont donc les siennes qui s’appliquent. Mettez Hermes à jour sur cet ordinateur pour les définir par discussion de groupe.',
  messageTruncated: 'Message tronqué : une discussion de groupe ne conserve que le début d’un long message.'
}

const de: GroupLimitsCopy = {
  limitsLabel: 'Gesprächslimits',
  limitsRounds: 'Rundenlimit',
  limitsMessages: 'Nachrichtenlimit',
  limitsTurnTimeout: 'Zeitlimit pro Zug (Min.)',
  limitsHint:
    'Nach jeder Nachricht, die du sendest, sprechen die Bots höchstens so viele Runden und Nachrichten miteinander und warten dann auf dich.',
  limitsTurnTimeoutHint: 'Maximale Laufzeit eines Mitglieds pro Zug. 0 hebt das Limit auf.',
  limitsUnsupported:
    'Das Gateway dieses Gruppenchats kann keine eigenen Limits pro Gruppenchat speichern, daher gelten die Limits des Gateways. Aktualisiere Hermes dort, um sie pro Gruppenchat festzulegen.',
  messageTruncated: 'Nachricht gekürzt: Ein Gruppenchat behält nur den Anfang langer Nachrichten.'
}

const es: GroupLimitsCopy = {
  limitsLabel: 'Límites de la conversación',
  limitsRounds: 'Límite de rondas',
  limitsMessages: 'Límite de mensajes',
  limitsTurnTimeout: 'Tiempo límite por turno (min)',
  limitsHint:
    'Después de cada mensaje que envías, los bots conversan como máximo este número de rondas y mensajes, y luego esperan tu respuesta.',
  limitsTurnTimeoutHint: 'Tiempo máximo que puede ejecutarse un miembro por turno. Pon 0 para no poner límite.',
  limitsUnsupported:
    'La pasarela de este chat de grupo no admite límites propios para cada chat de grupo, así que se usan los de la pasarela. Actualiza Hermes en ese equipo para definirlos por chat de grupo.',
  messageTruncated: 'Mensaje recortado: un chat de grupo solo conserva el comienzo de un mensaje largo.'
}

export const groupLimitsCopy: Record<
  'ar' | 'de' | 'en' | 'es' | 'fr' | 'ja' | 'ru' | 'zh' | 'zh-hant',
  GroupLimitsCopy
> = {
  ar,
  de,
  en,
  es,
  fr,
  ja,
  ru,
  zh,
  'zh-hant': zhHant
}
