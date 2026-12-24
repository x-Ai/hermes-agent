/** Translations of the messaging catalog's platform rows (Desktop: Settings → Messaging, "Available to
 *  install"; dashboard: Channels). The catalog API sends each row's summary and disclosure as English
 *  sentences cut from its plugin-catalog/<name>.yaml description (hermes_cli/catalog_platform_listing.py),
 *  so a translation is keyed by the exact sentence: a new or reworded one stays English until a row here
 *  carries it. Every row names all five locales. The coverage guard lives in the desktop's
 *  app/messaging/catalog-platform-localization.test.ts, which reads the shipped catalog. */
export const CATALOG_PLATFORM_LOCALES = ['zh', 'zh-hant', 'ja', 'ru', 'ar'] as const

export type CatalogPlatformLocale = (typeof CATALOG_PLATFORM_LOCALES)[number]

type CatalogPlatformRow = { en: string } & Record<CatalogPlatformLocale, string>

const ROWS: readonly CatalogPlatformRow[] = [
  // feishu summary
  {
    en: 'Feishu / Lark messaging platform (DMs, groups and topics over the official lark-oapi SDK in WebSocket or webhook mode, QR scan-to-create onboarding, native images, files, audio and video, interactive approval, slash-command confirmation and clarify cards, DM pairing and group @mention policies, drive document-comment replies, meeting invites, cron home-channel delivery) plus the feishu_doc / feishu_drive toolsets (feishu_doc_read, feishu_drive_list_comments, feishu_drive_list_comment_replies, feishu_drive_reply_comment, feishu_drive_add_comment).',
    zh: '飞书 / Lark 消息平台（基于官方 lark-oapi SDK，以 WebSocket 或 Webhook 模式支持私信、群聊和话题，扫码创建应用的引导流程，原生图片、文件、音频和视频，交互式审批、斜杠命令确认与澄清卡片，私信配对和群聊 @提及策略，云文档评论回复，会议邀请，定时任务的主页频道投递），外加 feishu_doc / feishu_drive 工具集（feishu_doc_read、feishu_drive_list_comments、feishu_drive_list_comment_replies、feishu_drive_reply_comment、feishu_drive_add_comment）',
    'zh-hant':
      '飛書 / Lark 訊息平台（透過官方 lark-oapi SDK，以 WebSocket 或 Webhook 模式支援私訊、群組與話題，掃碼建立應用程式的引導流程，原生圖片、檔案、音訊與影片，互動式核准、斜線指令確認與釐清卡片，私訊配對與群組 @提及政策，雲端文件留言回覆，會議邀請，排程工作的主頻道傳送），外加 feishu_doc / feishu_drive 工具集（feishu_doc_read、feishu_drive_list_comments、feishu_drive_list_comment_replies、feishu_drive_reply_comment、feishu_drive_add_comment）。',
    ja: 'Feishu / Lark メッセージングプラットフォーム（公式 lark-oapi SDK による WebSocket または Webhook モードでの DM・グループ・トピック、QR スキャンでアプリを作成するオンボーディング、ネイティブの画像・ファイル・音声・動画、対話型の承認カード、スラッシュコマンドの確認カードと確認質問カード、DM のペアリングとグループの @メンションポリシー、ドライブ文書のコメントへの返信、会議の招待、Cron のホームチャンネル配信）と feishu_doc / feishu_drive ツールセット（feishu_doc_read、feishu_drive_list_comments、feishu_drive_list_comment_replies、feishu_drive_reply_comment、feishu_drive_add_comment）。',
    ru: 'Платформа обмена сообщениями Feishu / Lark (личные сообщения, группы и темы через официальный SDK lark-oapi в режиме WebSocket или вебхука, подключение с созданием приложения по QR-коду, нативные изображения, файлы, аудио и видео, интерактивные карточки подтверждения, подтверждения слеш-команд и уточнения, сопряжение в личных сообщениях и правила @упоминаний в группах, ответы на комментарии к документам на Диске, приглашения на встречи, доставка cron в домашний канал), а также наборы инструментов feishu_doc / feishu_drive (feishu_doc_read, feishu_drive_list_comments, feishu_drive_list_comment_replies, feishu_drive_reply_comment, feishu_drive_add_comment).',
    ar: 'منصة المراسلة Feishu / Lark (الرسائل المباشرة والمجموعات والمواضيع عبر حزمة lark-oapi SDK الرسمية بوضع WebSocket أو webhook، وإعداد يُنشئ التطبيق بمسح رمز QR، والصور والملفات والصوت والفيديو الأصلية، وبطاقات تفاعلية للموافقة وتأكيد أوامر الشرطة المائلة والاستيضاح، وسياسات الإقران في الرسائل المباشرة والإشارة @ في المجموعات، والرد على تعليقات مستندات Drive، ودعوات الاجتماعات، وتسليم مهام cron إلى القناة الرئيسية)، إضافةً إلى مجموعتي الأدوات feishu_doc / feishu_drive (feishu_doc_read، feishu_drive_list_comments، feishu_drive_list_comment_replies، feishu_drive_reply_comment، feishu_drive_add_comment).'
  },
  // feishu disclosure
  {
    en: "messages, media, documents and comment threads travel between Feishu / Lark's servers (open.feishu.cn or open.larksuite.com) and your Hermes gateway using your own app ID and app secret.",
    zh: '消息、媒体、文档和评论线程会在飞书 / Lark 的服务器（open.feishu.cn 或 open.larksuite.com）与你的 Hermes 网关之间传输，使用的是你自己的 App ID 和 App Secret',
    'zh-hant':
      '訊息、媒體、文件與留言串會在飛書 / Lark 的伺服器（open.feishu.cn 或 open.larksuite.com）和你的 Hermes 閘道之間傳輸，使用的是你自己的 App ID 與 App Secret。',
    ja: 'メッセージ、メディア、ドキュメント、コメントスレッドは、自分のアプリ ID とアプリシークレットを使って、Feishu / Lark のサーバー（open.feishu.cn または open.larksuite.com）と Hermes ゲートウェイの間でやり取りされます。',
    ru: 'сообщения, медиафайлы, документы и ветки комментариев передаются между серверами Feishu / Lark (open.feishu.cn или open.larksuite.com) и вашим шлюзом Hermes с использованием вашего собственного App ID и App Secret.',
    ar: 'تنتقل الرسائل والوسائط والمستندات وسلاسل التعليقات بين خوادم Feishu / Lark (open.feishu.cn أو open.larksuite.com) وبوابة Hermes الخاصة بك باستخدام معرّف التطبيق وسرّ التطبيق الخاصين بك.'
  },
  // hermes-mobile-app-connector summary
  {
    en: "Connector for the Hermes Agent mobile apps: push notifications through a push relay (APNs and FCM) for finished turns, approvals, questions, cron and webhook deliveries and gateway restarts, with end-to-end encrypted previews and Live Activity snapshots, plus a send-only `push` gateway platform (deliver: push) and the mobile_device toolset that reaches a paired phone's Calendar, Reminders, Health, Contacts, location, alarms and timers (mobile_devices, mobile_request_result, mobile_calendar_events, mobile_calendar_create, mobile_reminders_list, mobile_reminder_create, mobile_reminder_complete, mobile_reminder_update, mobile_health_summary, mobile_health_log, mobile_location, mobile_contacts_search, mobile_alarms_list, mobile_alarm_create, mobile_timer_start, mobile_alarm_cancel).",
    zh: 'Hermes Agent 移动应用的连接器：通过推送中继（APNs 和 FCM）为已完成的轮次、审批、提问、定时任务和 Webhook 投递以及网关重启发送推送通知，支持端到端加密的预览和实时活动快照；外加一个仅发送的 `push` 网关平台（deliver: push），以及能访问已配对手机的日历、提醒事项、健康、通讯录、位置、闹钟和计时器的 mobile_device 工具集（mobile_devices、mobile_request_result、mobile_calendar_events、mobile_calendar_create、mobile_reminders_list、mobile_reminder_create、mobile_reminder_complete、mobile_reminder_update、mobile_health_summary、mobile_health_log、mobile_location、mobile_contacts_search、mobile_alarms_list、mobile_alarm_create、mobile_timer_start、mobile_alarm_cancel）',
    'zh-hant':
      'Hermes Agent 行動應用程式的連接器：透過推播中繼（APNs 與 FCM）為已完成的回合、核准、提問、排程工作與 Webhook 傳送以及閘道重新啟動發送推播通知，支援端對端加密的預覽與即時動態快照；外加一個僅傳送的 `push` 閘道平台（deliver: push），以及能存取已配對手機的行事曆、提醒事項、健康、聯絡人、位置、鬧鐘與計時器的 mobile_device 工具集（mobile_devices、mobile_request_result、mobile_calendar_events、mobile_calendar_create、mobile_reminders_list、mobile_reminder_create、mobile_reminder_complete、mobile_reminder_update、mobile_health_summary、mobile_health_log、mobile_location、mobile_contacts_search、mobile_alarms_list、mobile_alarm_create、mobile_timer_start、mobile_alarm_cancel）。',
    ja: 'Hermes Agent モバイルアプリ用のコネクター。プッシュリレー（APNs と FCM）を通じて、完了したターン、承認、質問、Cron と Webhook の配信、ゲートウェイの再起動をプッシュ通知し、エンドツーエンド暗号化されたプレビューとライブアクティビティのスナップショットに対応します。さらに送信専用の `push` ゲートウェイプラットフォーム（deliver: push）と、ペアリングしたスマートフォンのカレンダー、リマインダー、ヘルスケア、連絡先、位置情報、アラーム、タイマーにアクセスする mobile_device ツールセット（mobile_devices、mobile_request_result、mobile_calendar_events、mobile_calendar_create、mobile_reminders_list、mobile_reminder_create、mobile_reminder_complete、mobile_reminder_update、mobile_health_summary、mobile_health_log、mobile_location、mobile_contacts_search、mobile_alarms_list、mobile_alarm_create、mobile_timer_start、mobile_alarm_cancel）も含みます。',
    ru: 'Коннектор для мобильных приложений Hermes Agent: push-уведомления через push-ретранслятор (APNs и FCM) о завершённых ходах, подтверждениях, вопросах, доставках cron и вебхуков и перезапусках шлюза, со сквозным шифрованием превью и снимками Live Activity, а также платформа шлюза `push` только для отправки (deliver: push) и набор инструментов mobile_device, который получает доступ к Календарю, Напоминаниям, Здоровью, Контактам, геопозиции, будильникам и таймерам сопряжённого телефона (mobile_devices, mobile_request_result, mobile_calendar_events, mobile_calendar_create, mobile_reminders_list, mobile_reminder_create, mobile_reminder_complete, mobile_reminder_update, mobile_health_summary, mobile_health_log, mobile_location, mobile_contacts_search, mobile_alarms_list, mobile_alarm_create, mobile_timer_start, mobile_alarm_cancel).',
    ar: 'موصّل لتطبيقات Hermes Agent على الهاتف المحمول: إشعارات فورية عبر مُرحِّل إشعارات (APNs وFCM) للأدوار المكتملة والموافقات والأسئلة وتسليمات cron وwebhook وإعادة تشغيل البوابة، مع معاينات مشفّرة من طرف إلى طرف ولقطات للأنشطة المباشرة (Live Activity)، إضافةً إلى منصة بوابة `push` للإرسال فقط (deliver: push) ومجموعة الأدوات mobile_device التي تصل إلى التقويم والتذكيرات وصحتي وجهات الاتصال والموقع والمنبّهات والمؤقّتات في الهاتف المقترن (mobile_devices، mobile_request_result، mobile_calendar_events، mobile_calendar_create، mobile_reminders_list، mobile_reminder_create، mobile_reminder_complete، mobile_reminder_update، mobile_health_summary، mobile_health_log، mobile_location، mobile_contacts_search، mobile_alarms_list، mobile_alarm_create، mobile_timer_start، mobile_alarm_cancel).'
  },
  // hermes-mobile-app-connector disclosure
  {
    en: 'when paired, notifications, Live Activity snapshots and device wake requests are POSTed to the push relay URL you or the app configure (HERMES_MOBILE_PUSH_RELAY_URL or the pairing), carrying the install key as a bearer token that is never forwarded across redirects; previews are AES-256-GCM encrypted (a content-free alert when that is unavailable, never plaintext) and Live Activity snapshots carry only counts, times and HMAC-keyed ids, never names or text.',
    zh: '配对后，通知、实时活动快照和设备唤醒请求会以 POST 方式发送到你或应用配置的推送中继 URL（HERMES_MOBILE_PUSH_RELAY_URL 或配对信息），并携带安装密钥作为 Bearer 令牌，该令牌绝不会在重定向时被转发；预览使用 AES-256-GCM 加密（无法加密时发送不含内容的提醒，绝不发送明文），实时活动快照只包含计数、时间和经 HMAC 密钥处理的 ID，绝不包含名称或文本',
    'zh-hant':
      '配對後，通知、即時動態快照與裝置喚醒請求會以 POST 方式傳送到你或應用程式設定的推播中繼網址（HERMES_MOBILE_PUSH_RELAY_URL 或配對資訊），並攜帶安裝金鑰作為 Bearer 權杖，該權杖絕不會在重新導向時被轉送；預覽使用 AES-256-GCM 加密（無法加密時傳送不含內容的提醒，絕不傳送明文），即時動態快照只包含計數、時間與經 HMAC 金鑰處理的 ID，絕不包含名稱或文字。',
    ja: 'ペアリング後、通知、ライブアクティビティのスナップショット、デバイスのウェイクリクエストは、あなたまたはアプリが設定したプッシュリレーの URL（HERMES_MOBILE_PUSH_RELAY_URL またはペアリング情報）に POST されます。その際インストールキーをベアラートークンとして送りますが、リダイレクト先に転送されることはありません。プレビューは AES-256-GCM で暗号化され（暗号化できない場合は内容を含まない通知になり、平文は送りません）、ライブアクティビティのスナップショットに含まれるのは件数、時刻、HMAC キーで生成した ID だけで、名前やテキストは含まれません。',
    ru: 'после сопряжения уведомления, снимки Live Activity и запросы на пробуждение устройства отправляются методом POST на URL push-ретранслятора, который настроили вы или приложение (HERMES_MOBILE_PUSH_RELAY_URL или данные сопряжения), с ключом установки в качестве bearer-токена, который никогда не передаётся при перенаправлениях; превью шифруются AES-256-GCM (если это недоступно — уведомление без содержимого, но никогда не открытый текст), а снимки Live Activity содержат только количества, время и идентификаторы с ключом HMAC — никогда не имена и не текст.',
    ar: 'عند الإقران، تُرسَل الإشعارات ولقطات الأنشطة المباشرة (Live Activity) وطلبات تنبيه الجهاز عبر POST إلى عنوان URL لمُرحِّل الإشعارات الذي تضبطه أنت أو التطبيق (HERMES_MOBILE_PUSH_RELAY_URL أو بيانات الإقران)، حاملةً مفتاح التثبيت كرمز Bearer لا يُمرَّر أبدًا عبر عمليات إعادة التوجيه؛ وتُشفَّر المعاينات بـ AES-256-GCM (تنبيه خالٍ من المحتوى عند تعذّر ذلك، ولا نص صريح أبدًا)، ولا تحمل لقطات الأنشطة المباشرة سوى الأعداد والأوقات ومعرّفات مشتقة بمفتاح HMAC، ولا تحمل أبدًا أسماء أو نصوصًا.'
  },
  // homeassistant summary
  {
    en: 'Home Assistant gateway platform (state-change events in, persistent notifications and cron notify delivery out) plus the homeassistant toolset (ha_list_entities, ha_get_state, ha_list_services, ha_call_service).',
    zh: 'Home Assistant 网关平台（接收状态变更事件，发出持久通知和定时任务的 notify 投递），外加 homeassistant 工具集（ha_list_entities、ha_get_state、ha_list_services、ha_call_service）',
    'zh-hant':
      'Home Assistant 閘道平台（接收狀態變更事件，送出持續性通知與排程工作的 notify 傳送），外加 homeassistant 工具集（ha_list_entities、ha_get_state、ha_list_services、ha_call_service）。',
    ja: 'Home Assistant ゲートウェイプラットフォーム（状態変更イベントを受信し、永続通知と Cron の notify 配信を送信）と homeassistant ツールセット（ha_list_entities、ha_get_state、ha_list_services、ha_call_service）。',
    ru: 'Платформа шлюза Home Assistant (входящие события изменения состояния, исходящие постоянные уведомления и доставка cron через notify), а также набор инструментов homeassistant (ha_list_entities, ha_get_state, ha_list_services, ha_call_service).',
    ar: 'منصة بوابة Home Assistant (تستقبل أحداث تغيّر الحالة، وترسل الإشعارات الدائمة وتسليم مهام cron عبر notify)، إضافةً إلى مجموعة الأدوات homeassistant (ha_list_entities، ha_get_state، ha_list_services، ha_call_service).'
  },
  // qqbot summary
  {
    en: "QQ Bot messaging platform on Tencent's official QQ Bot API v2, where messages and media travel between Tencent's QQ Bot servers (bots.qq.com, api.sgroup.qq.com and the bot WebSocket) and your Hermes gateway using your own QQ Bot App ID and App Secret: DMs, group and guild chats over QQ's bot WebSocket, native media, voice transcription, scan-to-configure setup and cron home-channel delivery.",
    zh: '基于腾讯官方 QQ 机器人 API v2 的 QQ 机器人消息平台，消息和媒体在腾讯的 QQ 机器人服务器（bots.qq.com、api.sgroup.qq.com 和机器人 WebSocket）与你的 Hermes 网关之间传输，使用你自己的 QQ 机器人 App ID 和 App Secret：通过 QQ 机器人 WebSocket 支持私信、群聊和频道聊天，原生媒体，语音转写，扫码配置，以及定时任务的主页频道投递',
    'zh-hant':
      '以騰訊官方 QQ 機器人 API v2 為基礎的 QQ 機器人訊息平台，訊息與媒體在騰訊的 QQ 機器人伺服器（bots.qq.com、api.sgroup.qq.com 與機器人 WebSocket）和你的 Hermes 閘道之間傳輸，使用你自己的 QQ 機器人 App ID 與 App Secret：透過 QQ 機器人 WebSocket 支援私訊、群組與頻道聊天，原生媒體，語音轉錄，掃碼設定，以及排程工作的主頻道傳送。',
    ja: 'Tencent 公式の QQ Bot API v2 を使う QQ Bot メッセージングプラットフォーム。メッセージとメディアは、自分の QQ Bot App ID と App Secret を使って、Tencent の QQ Bot サーバー（bots.qq.com、api.sgroup.qq.com、ボットの WebSocket）と Hermes ゲートウェイの間でやり取りされます。QQ のボット WebSocket による DM・グループ・ギルドチャット、ネイティブメディア、音声の文字起こし、スキャンによる設定、Cron のホームチャンネル配信に対応します。',
    ru: 'Платформа обмена сообщениями QQ Bot на официальном QQ Bot API v2 от Tencent: сообщения и медиафайлы передаются между серверами QQ Bot компании Tencent (bots.qq.com, api.sgroup.qq.com и WebSocket бота) и вашим шлюзом Hermes с использованием вашего собственного App ID и App Secret для QQ Bot. Личные сообщения, групповые чаты и чаты гильдий через WebSocket бота QQ, нативные медиафайлы, расшифровка голосовых сообщений, настройка сканированием QR-кода и доставка cron в домашний канал.',
    ar: 'منصة المراسلة QQ Bot المبنية على واجهة QQ Bot API v2 الرسمية من Tencent، حيث تنتقل الرسائل والوسائط بين خوادم QQ Bot التابعة لـ Tencent (bots.qq.com، api.sgroup.qq.com، وWebSocket الروبوت) وبوابة Hermes الخاصة بك باستخدام App ID وApp Secret الخاصين بك في QQ Bot: الرسائل المباشرة ومحادثات المجموعات والنقابات عبر WebSocket روبوت QQ، والوسائط الأصلية، وتفريغ الرسائل الصوتية نصيًا، والإعداد بالمسح، وتسليم مهام cron إلى القناة الرئيسية.'
  },
  // qqbot disclosure
  {
    en: 'the plugin downloads attachment URLs from received messages, uploads voice audio to your configured speech-to-text provider (Zhipu GLM-ASR by default) when QQ has no transcript, contacts q.qq.com only during scan-to-configure setup, and its requests carry a User-Agent with the adapter, Python, OS and Hermes versions.',
    zh: '插件会下载收到的消息中的附件 URL；QQ 没有提供转写文本时，会把语音上传到你配置的语音转文字提供方（默认是智谱 GLM-ASR）；只在扫码配置期间访问 q.qq.com；它发出的请求带有 User-Agent，其中包含适配器、Python、操作系统和 Hermes 的版本',
    'zh-hant':
      '外掛程式會下載所收訊息中的附件網址；QQ 沒有提供轉錄文字時，會把語音上傳到你設定的語音轉文字供應商（預設為智譜 GLM-ASR）；只在掃碼設定期間連線 q.qq.com；其請求帶有 User-Agent，內含配接器、Python、作業系統與 Hermes 的版本。',
    ja: 'プラグインは受信メッセージの添付ファイル URL をダウンロードし、QQ に文字起こしがない場合は音声を設定済みの音声認識プロバイダー（デフォルトは Zhipu GLM-ASR）にアップロードします。q.qq.com に接続するのはスキャンによる設定中だけで、リクエストにはアダプター、Python、OS、Hermes の各バージョンを含む User-Agent が付きます。',
    ru: 'плагин скачивает вложения по URL из полученных сообщений, отправляет голосовые записи настроенному провайдеру распознавания речи (по умолчанию Zhipu GLM-ASR), если у QQ нет расшифровки, обращается к q.qq.com только во время настройки сканированием QR-кода, а его запросы содержат User-Agent с версиями адаптера, Python, ОС и Hermes.',
    ar: 'تنزّل الإضافة روابط المرفقات من الرسائل الواردة، وترفع الصوت إلى مزوّد تحويل الكلام إلى نص الذي أعددته (Zhipu GLM-ASR افتراضيًا) عندما لا يوفّر QQ نصًا مفرّغًا، ولا تتصل بـ q.qq.com إلا أثناء الإعداد بالمسح، وتحمل طلباتها ترويسة User-Agent تتضمن إصدارات المحوّل وPython ونظام التشغيل وHermes.'
  },
  // stream-platform summary
  {
    en: 'Talk to Hermes from a Stream voice ring.',
    zh: '通过 Stream 语音戒指与 Hermes 对话',
    'zh-hant': '透過 Stream 語音戒指與 Hermes 對話。',
    ja: 'Stream の音声リングで Hermes と会話できます。',
    ru: 'Общайтесь с Hermes через голосовое кольцо Stream.',
    ar: 'تحدّث إلى Hermes من خاتم Stream الصوتي.'
  },
  // stream-platform disclosure
  {
    en: "opens an HTTP listener on 127.0.0.1 only (port 8655); you choose how it is reached from the internet (Tailscale Funnel, a Cloudflare named tunnel, a reverse proxy) and the plugin starts no tunnel itself; every request must carry Stream's HMAC-SHA256 signature, checked against a signing secret stored through Hermes as STREAM_WEBHOOK_SECRET; the platform is trusted_inbound, so signed requests skip user allowlists and pairing, and spoken text is never read as a gateway command; with the default STREAM_FILTER=instruction every utterance you say to your ring is sent to your configured model, which decides whether it was meant for Hermes (prefix or mention filters it on your machine first); talks to Stream only through your own Stream MCP connection in Hermes, after you add it to the plugin's mcp_allowlist: it lists folders, creates or updates the Hermes folder, saves notes there, and reads your last few interactions to see what Stream answered; during setup it posts one empty request to the public address you give it and checks local ports 20241-20245 for a Cloudflare quick tunnel so it can warn you; keeps your webhook address and last-request times in stream_session.json and a log of the ring conversation (about 1 MB) in logs/stream-ring.jsonl under the Hermes home; one Python dependency (aiohttp>=3.10,<4); no shell commands, child processes, telemetry or self-update.",
    zh: '只在 127.0.0.1 上开启 HTTP 监听（端口 8655），如何从互联网访问由你决定（Tailscale Funnel、Cloudflare 命名隧道或反向代理），插件不会自己启动隧道；每个请求都须带有 Stream 的 HMAC-SHA256 签名，并用你在 Hermes 中保存为 STREAM_WEBHOOK_SECRET 的签名密钥校验；该平台属于 trusted_inbound，已签名的请求会跳过用户允许列表和配对，说出的话绝不会被当作网关命令；默认 STREAM_FILTER=instruction 时，你对戒指说的每句话都会发给你配置的模型，由它判断是不是对 Hermes 说的（前缀或提及过滤会先在你的机器上筛选）；只通过你在 Hermes 中自己的 Stream MCP 连接与 Stream 通信，前提是该连接已加入插件的 mcp_allowlist：它会列出文件夹、创建或更新 Hermes 文件夹并在其中保存笔记，还会读取你最近几次交互以查看 Stream 的回答；设置期间会向你提供的公网地址发送一次空请求，并检查本地端口 20241-20245 上有无 Cloudflare 快速隧道以便提醒你；Webhook 地址和最近请求时间保存在 Hermes 主目录的 stream_session.json，戒指对话日志（约 1 MB）保存在 logs/stream-ring.jsonl；一个 Python 依赖（aiohttp>=3.10,<4）；不执行 shell 命令，不创建子进程，没有遥测，也不会自我更新',
    'zh-hant':
      '只在 127.0.0.1 上開啟 HTTP 監聽（連接埠 8655）；要如何從網際網路連到它由你決定（Tailscale Funnel、Cloudflare 具名通道或反向代理），外掛程式本身不會啟動任何通道；每個請求都必須帶有 Stream 的 HMAC-SHA256 簽章，並以你透過 Hermes 儲存為 STREAM_WEBHOOK_SECRET 的簽署金鑰驗證；此平台屬於 trusted_inbound，因此已簽署的請求會略過使用者允許清單與配對，說出的話也絕不會被當成閘道指令讀取；在預設的 STREAM_FILTER=instruction 下，你對戒指說的每句話都會傳送給你設定的模型，由它判斷這句話是否是對 Hermes 說的（前綴或提及篩選會先在你的電腦上過濾）；只透過你在 Hermes 中自己的 Stream MCP 連線與 Stream 通訊，前提是你已把該連線加入外掛程式的 mcp_allowlist：它會列出資料夾、建立或更新 Hermes 資料夾、在其中儲存筆記，並讀取你最近幾次互動以查看 Stream 的回答；設定期間，它會向你提供的公開位址送出一次空白請求，並檢查本機連接埠 20241-20245 上是否有 Cloudflare 快速通道，以便提醒你；把你的 Webhook 位址與最近的請求時間保存在 Hermes 主目錄下的 stream_session.json，並把戒指對話記錄（約 1 MB）保存在 logs/stream-ring.jsonl；一個 Python 相依套件（aiohttp>=3.10,<4）；不執行 Shell 指令、不建立子處理程序、沒有遙測，也不會自行更新。',
    ja: '127.0.0.1 だけで HTTP リスナーを開きます（ポート 8655）。インターネットからの到達方法（Tailscale Funnel、Cloudflare の名前付きトンネル、リバースプロキシ）は自分で選び、プラグイン自体はトンネルを起動しません。すべてのリクエストには Stream の HMAC-SHA256 署名が必要で、Hermes に STREAM_WEBHOOK_SECRET として保存した署名シークレットで検証されます。このプラットフォームは trusted_inbound のため、署名済みリクエストはユーザー許可リストとペアリングをスキップし、話した内容がゲートウェイコマンドとして読まれることはありません。デフォルトの STREAM_FILTER=instruction では、リングに話しかけた発話はすべて設定済みのモデルに送られ、Hermes 宛てかどうかをモデルが判断します（プレフィックスやメンションのフィルターを使うと、先にこのマシン上で絞り込みます）。Stream とは Hermes 内の自分の Stream MCP 接続を通じてのみ、それもプラグインの mcp_allowlist に追加した後に限ってやり取りします。この接続でフォルダーを一覧し、Hermes フォルダーを作成・更新してメモを保存し、Stream の応答を確認するために直近のやり取りを数件読み取ります。セットアップ中は、指定した公開アドレスに空のリクエストを 1 回送り、警告できるようローカルポート 20241-20245 で Cloudflare のクイックトンネルを確認します。Webhook アドレスと最終リクエスト時刻を Hermes ホーム配下の stream_session.json に、リングとの会話ログ（約 1 MB）を logs/stream-ring.jsonl に保存します。Python の依存関係は 1 つ（aiohttp>=3.10,<4）。シェルコマンド、子プロセス、テレメトリ、自己更新はありません。',
    ru: 'открывает HTTP-слушатель только на 127.0.0.1 (порт 8655); как к нему подключаться из интернета (Tailscale Funnel, именованный туннель Cloudflare, обратный прокси), решаете вы, а сам плагин туннели не запускает; каждый запрос должен содержать подпись Stream HMAC-SHA256, которая проверяется секретом подписи, сохранённым через Hermes как STREAM_WEBHOOK_SECRET; платформа помечена как trusted_inbound, поэтому подписанные запросы минуют списки разрешённых пользователей и сопряжение, а произнесённый текст никогда не читается как команда шлюза; с фильтром по умолчанию STREAM_FILTER=instruction каждая фраза, сказанная кольцу, отправляется настроенной модели, которая решает, адресована ли она Hermes (фильтры по префиксу или упоминанию сначала отсеивают её на вашем компьютере); общается со Stream только через ваше собственное подключение Stream MCP в Hermes, после того как вы добавите его в mcp_allowlist плагина: через него плагин выводит список папок, создаёт или обновляет папку Hermes, сохраняет в ней заметки и читает несколько последних взаимодействий, чтобы узнать, что ответил Stream; во время настройки отправляет один пустой запрос на указанный вами публичный адрес и проверяет локальные порты 20241-20245 на наличие быстрого туннеля Cloudflare, чтобы предупредить вас; хранит адрес вебхука и время последних запросов в stream_session.json, а журнал разговора с кольцом (около 1 МБ) — в logs/stream-ring.jsonl в домашнем каталоге Hermes; одна зависимость Python (aiohttp>=3.10,<4); никаких shell-команд, дочерних процессов, телеметрии и самообновления.',
    ar: 'تفتح مستمع HTTP على 127.0.0.1 فقط (المنفذ 8655)؛ وأنت من يختار طريقة الوصول إليه من الإنترنت (Tailscale Funnel أو نفق Cloudflare مُسمّى أو وكيل عكسي)، ولا تشغّل الإضافة أي نفق بنفسها؛ ويجب أن يحمل كل طلب توقيع Stream من نوع HMAC-SHA256، ويُتحقق منه بسرّ توقيع مخزّن عبر Hermes باسم STREAM_WEBHOOK_SECRET؛ والمنصة من نوع trusted_inbound، لذا تتجاوز الطلبات الموقّعة قوائم السماح للمستخدمين والإقران، ولا يُقرأ النص المنطوق أبدًا كأمر للبوابة؛ ومع الإعداد الافتراضي STREAM_FILTER=instruction تُرسَل كل عبارة تقولها لخاتمك إلى النموذج الذي أعددته، ليقرر ما إذا كانت موجّهة إلى Hermes (مرشّحات البادئة أو الإشارة تصفّيها على جهازك أولًا)؛ ولا تتواصل مع Stream إلا عبر اتصال Stream MCP الخاص بك في Hermes، بعد أن تضيفه إلى mcp_allowlist الخاصة بالإضافة: فتسرد عبره المجلدات، وتنشئ مجلد Hermes أو تحدّثه، وتحفظ فيه الملاحظات، وتقرأ آخر تفاعلاتك لترى بماذا أجاب Stream؛ وأثناء الإعداد ترسل طلبًا فارغًا واحدًا إلى العنوان العام الذي تعطيه لها، وتفحص المنافذ المحلية 20241-20245 بحثًا عن نفق Cloudflare سريع لتحذّرك؛ وتحتفظ بعنوان webhook وأوقات آخر الطلبات في stream_session.json وبسجل محادثة الخاتم (نحو 1 ميغابايت) في logs/stream-ring.jsonl داخل مجلد Hermes الرئيسي؛ ولها اعتمادية Python واحدة (aiohttp>=3.10,<4)؛ ولا أوامر shell ولا عمليات فرعية ولا قياس عن بُعد ولا تحديث ذاتي.'
  },
  // weixin summary
  {
    en: "Weixin (personal WeChat) messaging platform over Tencent's iLink Bot API: QR login in `hermes gateway setup`, DMs with pairing or allowlists, native images, video, voice and documents through the encrypted CDN, and cron home-channel delivery (deliver=weixin).",
    zh: '基于腾讯 iLink Bot API 的个人微信消息平台：在 `hermes gateway setup` 中扫码登录，支持配对或允许列表的私信，通过加密 CDN 收发原生图片、视频、语音和文档，以及定时任务的主页频道投递（deliver=weixin）',
    'zh-hant':
      '以騰訊 iLink Bot API 為基礎的個人微信訊息平台：在 `hermes gateway setup` 中掃碼登入，支援配對或允許清單的私訊，透過加密 CDN 收發原生圖片、影片、語音與文件，以及排程工作的主頻道傳送（deliver=weixin）。',
    ja: 'Tencent の iLink Bot API を使う Weixin（個人用 WeChat）メッセージングプラットフォーム。`hermes gateway setup` での QR ログイン、ペアリングまたは許可リストによる DM、暗号化 CDN を介したネイティブの画像・動画・音声・ドキュメント、Cron のホームチャンネル配信（deliver=weixin）に対応します。',
    ru: 'Платформа обмена сообщениями Weixin (личный WeChat) на iLink Bot API от Tencent: вход по QR-коду в `hermes gateway setup`, личные сообщения с сопряжением или списками разрешённых, нативные изображения, видео, голосовые сообщения и документы через зашифрованную CDN, а также доставка cron в домашний канал (deliver=weixin).',
    ar: 'منصة المراسلة Weixin (حساب WeChat الشخصي) عبر واجهة iLink Bot API من Tencent: تسجيل الدخول برمز QR في `hermes gateway setup`، والرسائل المباشرة مع الإقران أو قوائم السماح، والصور والفيديو والصوت والمستندات الأصلية عبر شبكة CDN المشفّرة، وتسليم مهام cron إلى القناة الرئيسية (deliver=weixin).'
  },
  // weixin disclosure
  {
    en: "messages and media travel between Tencent's iLink servers (ilinkai.weixin.qq.com, novac2c.cdn.weixin.qq.com) and your Hermes gateway using the bot token from your own QR login, which is saved in your profile's .env and weixin/accounts/.",
    zh: '消息和媒体在腾讯 iLink 服务器（ilinkai.weixin.qq.com、novac2c.cdn.weixin.qq.com）与你的 Hermes 网关之间传输，使用你自己扫码登录获得的机器人令牌，该令牌保存在你的配置档案的 .env 和 weixin/accounts/ 中',
    'zh-hant':
      '訊息與媒體在騰訊 iLink 伺服器（ilinkai.weixin.qq.com、novac2c.cdn.weixin.qq.com）和你的 Hermes 閘道之間傳輸，使用你自己掃碼登入取得的機器人權杖，該權杖儲存在你設定檔的 .env 與 weixin/accounts/ 中。',
    ja: 'メッセージとメディアは、自分の QR ログインで得たボットトークンを使って、Tencent の iLink サーバー（ilinkai.weixin.qq.com、novac2c.cdn.weixin.qq.com）と Hermes ゲートウェイの間でやり取りされます。このトークンはプロファイルの .env と weixin/accounts/ に保存されます。',
    ru: 'сообщения и медиафайлы передаются между серверами iLink компании Tencent (ilinkai.weixin.qq.com, novac2c.cdn.weixin.qq.com) и вашим шлюзом Hermes с использованием токена бота, полученного при вашем входе по QR-коду; токен хранится в .env вашего профиля и в weixin/accounts/.',
    ar: 'تنتقل الرسائل والوسائط بين خوادم iLink التابعة لـ Tencent (ilinkai.weixin.qq.com، novac2c.cdn.weixin.qq.com) وبوابة Hermes الخاصة بك باستخدام الرمز المميّز للروبوت الناتج عن تسجيل دخولك برمز QR، والمحفوظ في ملف .env لملفك الشخصي وفي weixin/accounts/.'
  },
  // xchat summary
  {
    en: "X Chat gateway platform: talk to Hermes in X's end-to-end encrypted DMs.",
    zh: 'X Chat 网关平台：在 X 的端到端加密私信中与 Hermes 对话',
    'zh-hant': 'X Chat 閘道平台：在 X 的端對端加密私訊中與 Hermes 對話。',
    ja: 'X Chat ゲートウェイプラットフォーム。X のエンドツーエンド暗号化 DM で Hermes と会話できます。',
    ru: 'Платформа шлюза X Chat: общайтесь с Hermes в личных сообщениях X со сквозным шифрованием.',
    ar: 'منصة بوابة X Chat: تحدّث إلى Hermes في رسائل X المباشرة المشفّرة من طرف إلى طرف.'
  }
]

/** Per locale: the English sentence to its translation. */
export const CATALOG_PLATFORM_TEXT = Object.fromEntries(
  CATALOG_PLATFORM_LOCALES.map(locale => [locale, Object.fromEntries(ROWS.map(row => [row.en, row[locale]]))])
) as Record<CatalogPlatformLocale, Readonly<Record<string, string>>>

/** The sentence in `locale` when a row translates it into that locale, else the sentence as sent. */
export function localizeCatalogPlatformText(text: string, locale: string): string {
  const translations: Readonly<Record<string, string>> | undefined = Object.hasOwn(CATALOG_PLATFORM_TEXT, locale)
    ? CATALOG_PLATFORM_TEXT[locale as CatalogPlatformLocale]
    : undefined

  return translations && Object.hasOwn(translations, text) ? translations[text] : text
}
