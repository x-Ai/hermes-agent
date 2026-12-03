import { AR_PLURAL } from './ar_plural'
import type { TranslationOverrides } from './define-locale'

const turnCount = (count: number | string) =>
  AR_PLURAL(count, {
    one: 'دور واحد',
    two: 'دوران',
    few: `${count} أدوار`,
    many: `${count} دورًا`,
    other: `${count} دور`
  })

export const arChat = {
  timelineEvents: {
    modelChanged: 'تم تغيير النموذج',
    resumedInterruptedTurn: 'تم استئناف الدور المتوقف',
    personalityChanged: 'تم تغيير الشخصية',
    backgroundAgentWorkFinished: 'انتهى عمل الوكيل في الخلفية',
    backgroundAgentsFinished: count =>
      AR_PLURAL(count, {
        one: 'انتهى وكيل واحد في الخلفية',
        two: 'انتهى وكيلان في الخلفية',
        few: `انتهى ${count} وكلاء في الخلفية`,
        many: `انتهى ${count} وكيلًا في الخلفية`,
        other: `انتهى ${count} وكيل في الخلفية`
      }),
    backgroundProcessFinished: 'انتهت العملية في الخلفية'
  },
  quickEntry: {
    label: 'إدخال سريع',
    askPlaceholder: 'اسأل Hermes…',
    disconnectedPlaceholder: 'غير متصل — افتح Hermes لإعادة الاتصال',
    sendTo: 'إرسال إلى',
    targetSession: 'الجلسة المستهدفة',
    currentChat: 'المحادثة الحالية',
    newSession: 'جلسة جديدة'
  },
  petOverlay: {
    messagePlaceholder: 'رسالة…',
    openInHermes: 'فتح في Hermes'
  },
  composer: {
    message: 'الرسالة',
    botSelectionRequired: 'اختر روبوتًا قبل بدء محادثة أخرى.',
    botChatUnsupported: 'حدّث Hermes Desktop لفتح محادثة روبوت أخرى.',
    addContext: 'إضافة سياق',
    switchingProfile: profile => `جارٍ التبديل إلى ${profile}…`,
    switchingProfileSlow: 'لا يزال الاتصال جاريًا. الرسائل التي ترسلها الآن ستنتظر ثم تُرسل إلى هذا الوكيل.',
    switchProfileFailed: profile => `تعذّر التبديل إلى ${profile}`,
    willSendTo: profile => `سيُرسل إلى ${profile}`,
    placeholderStarting: 'جارٍ تشغيل Hermes...',
    placeholderReconnecting: 'جارٍ إعادة الاتصال بـ Hermes…',
    placeholderFollowUp: 'أرسل رسالة متابعة',
    newSessionPlaceholders: [
      'ماذا نبني؟',
      'أعط Hermes مهمة',
      'ما الذي تفكر فيه؟',
      'صف ما تحتاجه',
      'بماذا نبدأ؟',
      'اسأل أي شيء',
      'ابدأ بهدف'
    ],
    followUpPlaceholders: [
      'أرسل متابعة',
      'أضف المزيد من السياق',
      'حسّن الطلب',
      'ما التالي؟',
      'واصِل العمل',
      'طوّرها أكثر',
      'عدّل أو تابع'
    ],
    startVoice: 'بدء محادثة صوتية',
    openDirective: 'فتح',
    queueMessage: 'إضافة الرسالة إلى قائمة الانتظار',
    steer: 'توجيه التشغيل الحالي',
    stop: 'إيقاف',
    send: 'إرسال',
    speaking: 'يتحدث',
    transcribing: 'جارٍ التفريغ النصي',
    thinking: 'يفكر',
    muted: 'مكتوم',
    listening: 'يستمع',
    muteMic: 'كتم الميكروفون',
    unmuteMic: 'إلغاء كتم الميكروفون',
    stopListening: 'إيقاف الاستماع والإرسال',
    stopShort: 'إيقاف',
    endConversation: 'إنهاء المحادثة الصوتية',
    endShort: 'إنهاء',
    stopDictation: 'إيقاف الإملاء',
    transcribingDictation: 'جارٍ التفريغ النصي للإملاء',
    voiceControls: 'الصوت',
    voiceEngine: 'محرك المحادثة الصوتية',
    voiceEngineChained: 'تحويل الكلام إلى نص + صوت Hermes',
    voiceEngineLive: 'GPT-Live (ثنائي الاتجاه بالكامل، يفوّض المهام إلى Hermes)',
    voiceEngineLiveNeedsKey: 'يتطلب مفتاح OpenAI API',
    voiceEngineChangeFailed: 'تعذّر تغيير محرك المحادثة الصوتية',
    voiceEngineChainedShort: 'تحويل الكلام إلى نص',
    voiceEngineLiveShort: 'GPT-Live',
    voiceDictation: 'إملاء صوتي',
    speakReplies: 'قراءة الردود بصوت عالٍ',
    stopSpeakingReplies: 'إيقاف قراءة الردود بصوت عالٍ',
    wakeWordListening: phrase => `كلمة التنبيه: «${phrase}» — قيد الاستماع`,
    wakeWordOff: phrase => `كلمة التنبيه: «${phrase}» — معطّلة`,
    wakeWordPausedVoice: phrase => `كلمة التنبيه: «${phrase}» — متوقفة مؤقتًا أثناء المحادثة الصوتية`,
    wakeWordClickToEnable: 'انقر للتفعيل',
    lookupLoading: 'جار البحث...',
    lookupNoMatches: 'لا توجد نتائج',
    lookupTry: 'جرب',
    lookupOr: 'أو',
    atStarters: {
      file: 'إرفاق إشارة إلى ملف',
      folder: 'إرفاق إشارة إلى مجلد',
      url: 'إرفاق إشارة إلى رابط',
      image: 'إرفاق إشارة إلى صورة',
      tool: 'إرفاق إشارة إلى أداة',
      git: 'إرفاق سياق git'
    },
    atScopes: {
      file: 'الملفات',
      folder: 'المجلدات',
      url: 'الروابط',
      image: 'الصور',
      tool: 'الأدوات',
      git: 'Git'
    },
    commonCommands: 'الأوامر الشائعة',
    hotkeys: 'الاختصارات',
    helpFooter: 'يفتح اللوحة الكاملة · Backspace يُغلق هذه المساعدة',
    commandDescs: {
      '/help': 'عرض أوامر الشرطة المائلة في تطبيق سطح المكتب',
      '/clear': 'بدء جلسة جديدة',
      '/resume': 'استئناف جلسة محفوظة',
      '/details': 'التحكم في مستوى تفاصيل سجل المحادثة',
      '/copy': 'نسخ التحديد أو آخر رسالة من المساعد',
      '/quit': 'الخروج من hermes',
      '/start': 'الإقرار بإشارات البدء من المنصة دون رد',
      '/new': 'بدء محادثة جديدة في تطبيق سطح المكتب',
      '/topic': 'تفعيل جلسات المواضيع في رسائل Telegram الخاصة أو فحصها',
      '/history': 'عرض سجل المحادثة',
      '/save': 'حفظ سجل المحادثة الحالي بصيغة JSON',
      '/retry': 'إعادة إرسال آخر رسالة إلى الوكيل',
      '/prompt': 'كتابة الموجّه التالي في $EDITOR (بتنسيق Markdown) ثم إرساله',
      '/undo': 'الرجوع بعدد محدد من أدوار المستخدم وإعادة كتابة الموجّه (الافتراضي 1)',
      '/title': 'إعادة تسمية الجلسة الحالية',
      '/handoff': 'نقل هذه الجلسة إلى منصة مراسلة',
      '/branch': 'إنشاء فرع من آخر رسالة في محادثة جديدة',
      '/worktree': 'عرض أشجار عمل Git المعزولة أو سردها أو إنشاؤها أو تنظيفها',
      '/compress': 'ضغط سياق المحادثة الحالية',
      '/rollback':
        'عرض نقاط استعادة الملفات أو الاستعادة منها (تحافظ الاستعادة على تعديلاتك اليدوية، والخيار --all يتجاوز ذلك)',
      '/export': 'تصدير الملف الشخصي بإعداداته ومهاراته وسمته إلى أرشيف قابل للمشاركة',
      '/import': 'استيراد أرشيف مشترك كملف شخصي جديد',
      '/stop': 'إيقاف الدور الجاري والعمليات الخلفية',
      '/pause': 'إيقاف كل عمل جديد مؤقتًا على مستوى النظام (إيقاف طارئ)؛ للاستئناف: /pause off',
      '/bg': 'تشغيل موجّه في جلسة منفصلة في الخلفية',
      '/btw': 'طرح سؤال جانبي عن المحادثة دون مقاطعتها',
      '/agents': 'عرض الوكلاء النشطين والمهام الجارية',
      '/journey': 'فتح مخطط الذاكرة — المهارات والذكريات عبر الزمن',
      '/queue':
        'إضافة موجّه إلى قائمة الانتظار للدور التالي، أو عرض الموجّهات المنتظرة أو تعديلها أو حذفها أو نقلها أو مسحها',
      '/steer': 'إدراج رسالة بعد استدعاء الأداة التالي دون مقاطعة العمل',
      '/goal': 'تحديد هدف دائم يعمل عليه Hermes عبر الأدوار حتى يتحقق',
      '/refine': 'مراجعة هذه المحادثة وحفظ الدروس في الذاكرة أو المهارات',
      '/review': 'تشغيل وكيل فرعي مستقل لمراجعة العمل الذي نوقش للتو (PR أو كود أو مستندات)',
      '/loop': 'إعادة تشغيل موجّه على فترات منتظمة في هذه الجلسة',
      '/plan': 'كتابة خطة تنفيذ بتنسيق Markdown في .hermes/plans/ دون تنفيذ أي شيء',
      '/moa': 'تشغيل موجّه واحد عبر الإعداد المسبق الافتراضي لـ Mixture of Agents، ثم استعادة نموذجك',
      '/status': 'عرض حالة الجلسة الحالية',
      '/context': 'عرض تفصيلي لنافذة السياق: مقياس الاستخدام والتوزيع حسب الفئة وإحصاءات الضغط ومعدل الإنتاجية',
      '/whoami': 'عرض صلاحيتك في أوامر الشرطة المائلة (مسؤول / مستخدم)',
      '/profile': 'تبديل ملف Hermes الشخصي النشط',
      '/config': 'عرض الإعدادات الحالية',
      '/personality': 'اختيار شخصية محددة مسبقًا',
      '/timestamps': 'تبديل الطوابع الزمنية [HH:MM] في الرسائل و/history',
      '/diff': 'عرض تغييرات Git في مجلد العمل',
      '/yolo': 'تبديل YOLO — الموافقة التلقائية على الأوامر الخطرة',
      '/approvals': 'عرض وضع الموافقة الدائم على الأوامر الخطرة أو ضبطه',
      '/reasoning': 'مستوى الاستدلال أو طريقة عرضه [<level> [--global]|show|hide|full|clamp]',
      '/skin': 'تبديل سمة التطبيق أو الانتقال إلى السمة التالية',
      '/skin list': 'عرض سمات التطبيق المتاحة',
      '/skin next': 'الانتقال إلى سمة التطبيق التالية',
      '/wake': 'التحكم في مستمع كلمة التنبيه [on|off|status]',
      '/autoprune': 'تشغيل التنظيف التلقائي للجلسات القديمة أو إيقافه',
      '/tools': 'إدارة الأدوات: /tools [list|disable|enable] [name...]',
      '/skills': 'مراجعة عمليات كتابة المهارات المعلقة ووضع الموافقة',
      '/memory': 'مراجعة عمليات كتابة الذاكرة المعلقة أو تبديل طلب الموافقة',
      '/bundles': 'عرض حزم المهارات (اختصارات /<name> لعدة مهارات معًا)',
      '/pet': 'تبديل تميمة petdex أو تبنّي واحدة (/pet و/pet list و/pet boba)',
      '/hatch': 'إنشاء حيوان أليف جديد (يفتح مولّد الحيوانات الأليفة)',
      '/learn': 'تعلم مهارة قابلة لإعادة الاستخدام من المجلدات أو الروابط أو المحادثة أو الملاحظات',
      '/init': 'فحص المستودع لإنشاء تعليمات AGENTS.md أو تحديثها',
      '/suggestions': 'مراجعة عمليات الأتمتة المقترحة وقبولها أو رفضها',
      '/blueprint': 'إعداد أتمتة من قالب مخطط',
      '/browser': 'إدارة متصفح الوكيل [connect|disconnect|status]',
      '/palette': 'فتح لوحة الأوامر (أو Ctrl+P)',
      '/usage': 'عرض استخدام الرموز وحدود الطلبات؛ reset يسترد إعادة ضبط محفوظة لحدود Codex',
      '/platform': 'إيقاف منصة بوابة متعثرة مؤقتًا أو استئنافها أو عرضها',
      '/version': 'عرض إصدار Hermes Agent',
      '/debug': 'تقرير تصحيح الأخطاء (الإصدارات وأسماء مفاتيح الإعداد وأعداد الأخطاء؛ دون نص السجلات): يعرض إشعار الخصوصية أولًا؛ /debug upload يشارك الروابط',
      '/model': 'تبديل نموذج هذه الجلسة'
    },
    slashGroups: {
      Session: 'الجلسة',
      Configuration: 'الإعدادات',
      Info: 'معلومات',
      'Tools & Skills': 'الأدوات والمهارات',
      'User commands': 'أوامر المستخدم',
      'Plugin commands': 'أوامر الإضافات',
      Commands: 'الأوامر',
      Skills: 'المهارات',
      Options: 'الخيارات',
      Themes: 'السمات',
      Sessions: 'الجلسات'
    },
    browseAllSessions: 'تصفح كل الجلسات…',
    currentThemeLabel: label => `${label} (الحالية)`,
    hotkeyDescs: {
      'composer.mention': 'الإشارة إلى الملفات والمجلدات والروابط وgit',
      'composer.slash': 'لوحة أوامر الشرطة المائلة',
      'composer.help': 'هذه المساعدة السريعة (احذف للإخفاء)',
      'composer.sendNewline': 'إرسال · Shift+Enter لسطر جديد',
      'composer.sendQueued': 'إرسال الدور التالي في قائمة الانتظار',
      'keybinds.openPanel': 'كل اختصارات لوحة المفاتيح',
      'composer.cancel': 'إغلاق النافذة المنبثقة · إلغاء التشغيل',
      'composer.history': 'التنقل في النافذة المنبثقة / السجل'
    },
    attachUrlTitle: 'إرفاق رابط',
    attachUrlDesc: 'سيجلب Hermes الصفحة ويضيفها كسياق لهذا الدور.',
    urlPlaceholder: 'https://example.com',
    urlHintPre: 'أدخل الرابط كاملًا، مثلًا ',
    attach: 'إرفاق',
    queued: count => `${count} في قائمة الانتظار`,
    queuedPaused: count => `${count} في قائمة الانتظار — متوقفة مؤقتًا`,
    attachmentOnly: 'دور بمرفقات فقط',
    emptyTurn: 'دور فارغ',
    hiddenQueued: 'ملاحظة إعداد',
    attachments: count =>
      AR_PLURAL(count, {
        one: 'مرفق واحد',
        two: 'مرفقان',
        few: `${count} مرفقات`,
        many: `${count} مرفقًا`,
        other: `${count} مرفق`
      }),
    editingInComposer: 'قيد التحرير في المحرّر',
    editingQueuedInComposer: 'جارٍ تحرير دور منتظر في المحرّر',
    restoredDraftNotice: 'تمت استعادة رسالتك غير المُرسلة',
    restoredDraftUndo: 'تراجع',
    queueEdit: 'تحرير',
    queueExpand: 'توسيع',
    queueCollapse: 'طي',
    queueSendNext: 'إرسالها تاليا',
    queueSteer: 'توجيه — إعادة توجيه الدور الجاري الآن',
    queueSend: 'إرسالها الآن',
    queueDelete: 'حذف',
    queueResume: 'استئناف',
    queueResumeTip: 'أُوقفت قائمة الانتظار مؤقتًا بزر الإيقاف — استأنف إرسال الأدوار المنتظرة',
    queueStuckTitle: 'لم تُرسَل الرسالة المنتظرة',
    queueStuckBody: 'ظل دور في قائمة الانتظار يفشل في الإرسال. ما زال في قائمة الانتظار — حاول إرساله مرة أخرى.',
    queueDroppedTitle: 'أُزيل موجّه من قائمة الانتظار',
    queueDroppedBody:
      'أُزيل هذا العنصر من قائمة انتظار تعمل في الخلفية لأن جلسته تعذّر استئنافها بعد محاولات متكررة. لم يتأثر أي شيء آخر في قائمة الانتظار.',
    terminalSelectionMissingTitle: 'تحديد الطرفية غير متاح',
    terminalSelectionMissingBody:
      'أعد تحديد أسطر الطرفية (Ctrl/Cmd+L) قبل الإرسال — لا يحتوي هذا الوسم على النص الأصلي.',
    queuedTerminalSelectionExpiredBody:
      'تحديد الطرفية في قائمة الانتظار لم يعد متاحا. أعد تحديد الأسطر (Ctrl/Cmd+L) وضع الرسالة في القائمة مجددا.',
    previewUnavailable: 'المعاينة غير متاحة',
    previewLabel: label => `معاينة ${label}`,
    couldNotPreview: label => `تعذرت معاينة ${label}`,
    removeAttachment: label => `إزالة ${label}`,
    dictating: 'جار الإملاء',
    preparingAudio: 'جار تجهيز الصوت',
    speakingResponse: 'جار قراءة الرد',
    readingAloud: 'جار القراءة بصوت عال',
    themeSuggestions: 'اقتراحات سمات التطبيق',
    noMatchingThemes: 'لا توجد سمات مطابقة.',
    themeTryPre: 'جرّب ',
    themeTryPost: '.',
    attachLabel: 'إرفاق',
    files: 'ملفات…',
    folder: 'مجلد…',
    images: 'صور…',
    pasteImage: 'لصق صورة',
    url: 'رابط…',
    promptSnippets: 'مقتطفات الموجّهات…',
    tipPre: 'نصيحة: اكتب ',
    tipPost: ' للإشارة إلى الملفات ضمن النص.',
    snippetsTitle: 'مقتطفات الموجّهات',
    snippetsDesc: 'اختر موجّهًا أوليًا لإدراجه في المحرّر.',
    dropFiles: 'أفلت الملفات للإرفاق',
    dropSession: 'أفلت لربط هذه المحادثة',
    snippets: {
      codeReview: {
        label: 'مراجعة الكود',
        description: 'دقّق التغيير الحالي بحثًا عن الانحدارات والحالات الحدّية المُغفلة والاختبارات المفقودة.',
        text: 'يرجى مراجعة هذا بحثًا عن الأخطاء والانحدارات والاختبارات المفقودة.'
      },
      implementationPlan: {
        label: 'خطة التنفيذ',
        description: 'ضع تصورًا للنهج قبل تعديل الكود حتى تبقى الفروقات مركّزة.',
        text: 'يرجى وضع خطة تنفيذ موجزة قبل تغيير الكود.'
      },
      explainThis: {
        label: 'اشرح هذا',
        description: 'اشرح كيفية عمل الكود المحدد واربطه بالملفات الرئيسية.',
        text: 'يرجى شرح كيفية عمل هذا وإرشادي إلى الملفات الرئيسية.'
      }
    },
    wakeWord: phrase => `كلمة التنبيه «${phrase}»`
  },
  statusStack: {
    agents: 'الوكلاء',
    background: count => `${count} في الخلفية`,
    goalActive: 'الهدف نشط',
    goalBlocked: 'الهدف متعثّر',
    goalDone: 'اكتمل الهدف',
    goalPaused: 'الهدف متوقف مؤقتًا',
    goalWaiting: 'الهدف قيد الانتظار',
    subagents: count =>
      AR_PLURAL(count, {
        one: 'وكيل فرعي واحد',
        two: 'وكيلان فرعيان',
        few: `${count} وكلاء فرعيين`,
        many: `${count} وكيلًا فرعيًا`,
        other: `${count} وكيل فرعي`
      }),
    todos: (done, total) => `المهام ${done}/${total}`,
    previousTodos: (done, total) => `المهام السابقة ${done}/${total}`,
    running: 'قيد التشغيل',
    stop: 'إيقاف',
    dismiss: 'إغلاق',
    exit: code => `رمز الخروج ${code}`,
    control: {
      goalActiveTurns: (turn, maxTurns) => `الدور ${turn}/${maxTurns}`,
      goalDoneTurns: turns => turnCount(turns),
      goalTurn: turn => `الدور ${turn}`,
      goalActions: 'إجراءات الهدف',
      viewDetails: 'عرض التفاصيل',
      addCriterion: 'إضافة معيار',
      addCriterionDialogTitle: 'إضافة معيار',
      addCriterionPlaceholder: 'أدخل نص المعيار...',
      criterionLabel: 'المعيار',
      pauseGoal: 'إيقاف الهدف مؤقتاً',
      resumeGoal: 'استئناف الهدف',
      resumeNow: 'استئناف الآن',
      clearGoal: 'مسح الهدف',
      clearGoalConfirmTitle: 'مسح الهدف؟',
      clearGoalConfirmBody: 'هل أنت متأكد من مسح الهدف النشط؟ لا يمكن التراجع عن هذا الإجراء.',
      copyCriterion: index => `نسخ المعيار ${index}`,
      removeCriterion: index => `إزالة المعيار ${index}`,
      removeCriterionConfirmTitle: index => `إزالة المعيار ${index}؟`,
      removeCriterionConfirmBody: index => `هل أنت متأكد من إزالة المعيار ${index}؟`,
      clearCriteria: 'مسح جميع المعايير',
      clearCriteriaConfirmTitle: 'مسح جميع المعايير؟',
      clearCriteriaConfirmBody: 'هل أنت متأكد من رغبتك في إزالة جميع المعايير من هذا الهدف؟',
      criteriaHeader: count => `المعايير · ${count}`,
      noCriteria: 'لا توجد معايير',
      goalDetailsTitle: 'تفاصيل الهدف',
      objectiveLabel: 'الهدف',
      contractOutcome: 'النتيجة',
      contractVerification: 'التحقق',
      contractConstraints: 'القيود',
      contractBoundaries: 'الحدود',
      contractStopWhen: 'التوقف عند',
      waitBarrierTitle: 'شرط الانتظار',
      waitUntil: target => `في الانتظار حتى ${target}`,
      waitSession: target => `في انتظار الجلسة ${target}`,
      waitPid: pid => `في انتظار العملية ${pid}`,
      qualityGatesTitle: 'بوابات الجودة',
      gateCommand: 'الأمر',
      gateAttempts: (attempts, max) => `المحاولات ${attempts}/${max}`,
      gateTimeout: seconds => `المهلة ${seconds} ث`,
      gateLastExit: code => (code === null ? 'قيد الانتظار' : `رمز الخروج: ${code}`),
      loopActive: 'التكرار نشط',
      loopPaused: 'التكرار متوقف مؤقتاً',
      loopDeferred: 'التكرار مؤجل',
      loopFinished: 'انتهى التكرار',
      loopRuns: runs =>
        AR_PLURAL(runs, {
          zero: `${runs} تشغيلات`,
          one: 'تشغيل واحد',
          two: 'تشغيلان',
          few: `${runs} تشغيلات`,
          many: `${runs} تشغيلًا`,
          other: `${runs} تشغيل`
        }),
      loopRunCount: (current, total) => `التشغيل ${current}/${total}`,
      loopNext: time => `التالي بعد ${time}`,
      loopEverySeconds: seconds => `كل ${seconds} ث`,
      loopEveryMinutes: minutes => `كل ${minutes} د`,
      loopEveryHours: hours => `كل ${hours} س`,
      loopSelfPaced: 'ذاتي الإيقاع',
      loopActions: 'إجراءات التكرار',
      pauseLoop: 'إيقاف التكرار مؤقتاً',
      resumeLoop: 'استئناف التكرار',
      stopLoop: 'إيقاف التكرار',
      stopLoopConfirmTitle: 'إيقاف التكرار؟',
      stopLoopConfirmBody: 'هل أنت متأكد من رغبتك في إيقاف هذا التكرار؟',
      dismissLoop: 'إزالة التكرار',
      loopPromptLabel: 'الموجّه',
      loopCadenceLabel: 'الإيقاع',
      loopUntilLabel: 'شرط الانتهاء',
      loopDeferredNotice: 'الهدف النشط يتحكم بالجلسة حالياً.',
      loopAwaitingResponse: 'في انتظار الاستجابة',
      heartbeatActive: 'النبض نشط',
      heartbeatPaused: 'النبض متوقف مؤقتاً',
      heartbeatEveryMinutes: minutes => `كل ${minutes} د`,
      heartbeatEveryHours: hours => `كل ${hours} س`,
      heartbeatEverySeconds: seconds => `كل ${seconds} ث`,
      heartbeatNext: time => `التالي بعد ${time}`,
      dueWaitingForIdle: 'حان الموعد — في انتظار الخمول',
      heartbeatActions: 'إجراءات النبض',
      pauseHeartbeat: 'إيقاف النبض مؤقتاً',
      resumeHeartbeat: 'استئناف النبض',
      clearHeartbeat: 'مسح النبض',
      clearHeartbeatConfirmTitle: 'مسح النبض؟',
      clearHeartbeatConfirmBody: 'هل أنت متأكد من رغبتك في مسح هذا النبض؟',
      heartbeatFiredCount: count =>
        AR_PLURAL(count, {
          zero: `انطلق ${count} مرات`,
          one: 'انطلق مرة واحدة',
          two: 'انطلق مرتين',
          few: `انطلق ${count} مرات`,
          many: `انطلق ${count} مرة`
        }),
      actionFailed: msg => `فشل الإجراء: ${msg}`,
      actionSucceeded: 'تم الإجراء بنجاح',
      copySuccess: 'تم نسخ المعيار إلى الحافظة',
      copyFailure: 'تعذّر نسخ المعيار إلى الحافظة',
      continuationFailed: 'تعذّر إرسال متابعة الهدف',
      continuationQueued: 'تم استئناف الهدف — المتابعة في قائمة الانتظار حتى انتهاء الدور الحالي',
      continuationBusy: 'تم استئناف الهدف — الجلسة مشغولة، أوقف الرد الحالي أولاً (زر الإيقاف أو Esc) للمتابعة',
      controlUnavailable: msg => `عناصر تحكم الجلسة غير متاحة: ${msg}`,
      dismissError: 'إغلاق رسالة الخطأ',
      add: 'إضافة'
    },
    coding: {
      title: 'شجرة العمل',
      noBranch: 'لا يوجد فرع',
      detached: 'منفصل',
      clean: 'نظيف',
      changed: count =>
        AR_PLURAL(count, {
          one: 'تغيير واحد',
          two: 'تغييران',
          few: `${count} تغييرات`,
          many: `${count} تغييرًا`,
          other: `${count} تغيير`
        }),
      ahead: count =>
        AR_PLURAL(count, {
          one: 'متقدم بإيداع واحد',
          two: 'متقدم بإيداعين',
          few: `متقدم بـ ${count} إيداعات`,
          many: `متقدم بـ ${count} إيداعًا`,
          other: `متقدم بـ ${count} إيداع`
        }),
      behind: count =>
        AR_PLURAL(count, {
          one: 'متأخر بإيداع واحد',
          two: 'متأخر بإيداعين',
          few: `متأخر بـ ${count} إيداعات`,
          many: `متأخر بـ ${count} إيداعًا`,
          other: `متأخر بـ ${count} إيداع`
        }),
      review: 'مراجعة',
      close: 'إغلاق',
      openChanges: 'فتح التغييرات',
      openFile: 'فتح الملف',
      stage: 'إدراج',
      unstage: 'إلغاء الإدراج',
      stageAll: 'إدراج الكل',
      viewAsTree: 'عرض كشجرة',
      viewAsList: 'عرض كقائمة',
      revert: 'تراجع',
      revertAll: 'التراجع عن الكل',
      revertConfirm: 'هل تريد تجاهل التغييرات على هذا الملف واستعادته إلى الحالة المُودعة؟ لا يمكن التراجع عن هذا.',
      revertAllConfirm: 'هل تريد تجاهل كل التغييرات واستعادة الملفات إلى الحالة المُودعة؟ لا يمكن التراجع عن هذا.',
      staged: 'مُدرَج',
      noChanges: 'لا توجد تغييرات',
      notRepo: 'ليس مستودع git',
      noDiff: 'لا توجد فروقات لعرضها',
      scopeUncommitted: 'غير مُودَع',
      scopeBranch: 'فرع',
      scopeLastTurn: 'آخر دور',
      readOnlyScope: 'عرض للقراءة فقط — الإدراج والتراجع والإيداع تعمل على «غير مُودَع» فقط',
      commit: 'إيداع',
      commitAndPush: 'إيداع ودفع',
      commitPlaceholder: shortcut => `رسالة (${shortcut} للإيداع)`,
      generateCommitMessage: 'توليد رسالة الإيداع',
      stopGenerating: 'إيقاف التوليد',
      createPr: 'إنشاء PR',
      openPr: 'فتح PR',
      ghMissing: 'ثبّت GitHub CLI (gh) وسجّل الدخول لفتح طلبات السحب',
      agentShip: 'اطلب من Hermes فتح PR',
      agentShipUnavailable: 'المحادثة التي تملك هذه التغييرات ليست على الشاشة.',
      agentShipPrompt:
        'راجع التغييرات الحالية، وأودعها برسالة إيداع واضحة وفق Conventional Commits، وادفع الفرع، وافتح طلب سحب.',
      newBranch: 'فرع جديد',
      branchOffFrom: base => `فرع جديد من ${base}`,
      switchTo: branch => `التبديل إلى ${branch}`,
      switchFailed: branch => `تعذّر التبديل إلى ${branch}`,
      worktrees: 'أشجار العمل'
    },
    hideStack: 'إخفاء لوحة الحالة',
    showStack: 'إظهار لوحة الحالة'
  },
  prompts: {
    gatewayDisconnected: 'Hermes غير متصل الآن. أعد الاتصال، ثم أعد الإرسال.',
    sudoSendFailed: 'تعذّر إرسال كلمة مرور sudo',
    sudoRequestClosed: 'توقف الأمر عن انتظار كلمة المرور. شغّله مرة أخرى.',
    secretSendFailed: 'تعذّر إرسال السر',
    sudoTitle: 'كلمة مرور المسؤول',
    sudoDesc:
      'راجع الأمر قبل إدخال كلمة مرور sudo. يحتفظ بها Hermes في الذاكرة ويمرّرها إلى sudo، لا إلى النموذج، لهذا الأمر ولأي أمر sudo لاحق في هذه الجلسة. لا يزال ناتج الأمر يُرسل إلى النموذج.',
    sudoPlaceholder: 'كلمة مرور sudo',
    secretTitle: 'مطلوب سر',
    secretDesc: 'يحتاج Hermes إلى بيانات اعتماد للمتابعة.',
    secretPlaceholder: 'القيمة السرية',
    vaultUnlockSendFailed: 'تعذر إرسال كلمة المرور الرئيسية',
    vaultUnlockTitle: name => `فتح قفل ${name}`,
    vaultUnlockDesc: name =>
      `يريد الوكيل تسجيل الدخول إلى موقع ببيانات دخول محفوظة في ${name}. أدخل كلمة المرور الرئيسية لفتح القفل لهذه الجلسة — تُسلَّم مباشرة إلى ${name} على هذا الجهاز ولا تُخزَّن ولا تُعرض على الوكيل.`,
    vaultUnlockPlaceholder: 'كلمة المرور الرئيسية',
    vaultUnlockKeepLocked: 'إبقاؤه مقفلًا',
    vaultUnlockConfirm: 'فتح القفل',
    vaultSaveSendFailed: 'تعذر حفظ بيانات الدخول',
    vaultSaveTitle: site => `حفظ بيانات الدخول إلى ${site}؟`,
    vaultSaveDesc: origin =>
      `وصل Hermes إلى صفحة تسجيل الدخول في ${origin} ولا توجد بيانات دخول محفوظة لها. أدخلها هنا مرة واحدة؛ تُشفَّر على هذا الجهاز وتُملأ في الصفحة مباشرة، ولا يرى النموذج كلمة المرور أبدًا.`,
    vaultSaveIdentifierLabel: 'البريد الإلكتروني أو اسم المستخدم',
    vaultSaveIdentifierPlaceholder: 'you@example.com',
    vaultSavePasswordPlaceholder: 'كلمة المرور',
    vaultSaveFootnote: 'أدِر بيانات الدخول المحفوظة من الإعدادات ← كلمات المرور وتسجيلات الدخول.',
    vaultSaveDecline: 'عدم الحفظ',
    vaultSaveConfirm: 'حفظ وتسجيل الدخول',
    vaultCodeSendFailed: 'تعذر إرسال الرمز',
    vaultCodeTitle: site => `رمز التحقق لـ ${site}`,
    vaultCodeDesc: site =>
      `يطلب ${site} رمزًا لمرة واحدة (رسالة نصية أو بريد إلكتروني أو تطبيق مصادقة). أدخله هنا وسيكتبه Hermes في الصفحة؛ لا يراه النموذج أبدًا.`,
    vaultCodeLabel: 'الرمز',
    vaultCodeFootnote:
      'تلميح: احفظ مفتاح المصادقة مع بيانات الدخول هذه في الإعدادات ← كلمات المرور وتسجيلات الدخول وسيُدخل Hermes الرموز نيابةً عنك.',
    vaultCodeSkip: 'تخطٍ',
    vaultCodeConfirm: 'إدخال الرمز',
    reconnect: 'إعادة الاتصال',
    sudoCommandUnavailable: 'لم يقدّم هذا الوكيل الأمر. ألغِ الطلب إذا لم تتمكن من التحقق منه في المحادثة.',
    sudoInstallDesc:
      'يحتاج Hermes إلى كلمة مرور sudo لتثبيت حزم Bot Screen (TigerVNC + Xfce) على مضيف البوابة. تُرسل إلى ذلك المضيف فقط.'
  },
  desktop: {
    audioReadFailed: 'تعذّرت قراءة الصوت المسجَّل',
    compressingContext: 'جارٍ ضغط السياق…',
    compressingContextFor: topic => `جارٍ ضغط السياق مع التركيز على: ${topic}`,
    compressLockHeld: 'هناك ضغط آخر قيد التشغيل بالفعل لهذه الجلسة. انتظر حتى ينتهي ثم حاول مجددًا.',
    sessionUnavailable: 'الجلسة غير متاحة',
    createSessionFailed: 'تعذّر إنشاء جلسة جديدة',
    promptFailed: 'فشل إرسال الرسالة',
    providerCredentialRequired: 'أضف بيانات اعتماد المزوّد قبل إرسال رسالتك الأولى.',
    readinessChecksDisagree: 'يُبلغ setup.status عن بيانات اعتماد مُعدّة، لكن تحديد إعدادات التشغيل ما زال يفشل.',
    emptySlashCommand: 'أمر شرطة مائلة فارغ',
    slashCommandIgnoredTitle: 'لم يتم إرسال الأمر',
    slashCommandIgnoredBody: 'لا يمكن دمج أوامر الشرطة المائلة مع المرفقات. أزل المرفق أو أرسل الأمر منفصلًا.',
    desktopCommands: 'أوامر تطبيق سطح المكتب',
    skillCommandsAvailable: count =>
      AR_PLURAL(count, {
        one: 'يتوفر أمر مهارة واحد.',
        two: 'يتوفر أمرا مهارة.',
        few: `تتوفر ${count} أوامر مهارات.`,
        many: `يتوفر ${count} أمر مهارة.`
      }),
    warningLine: message => `تحذير: ${message}`,
    yoloArmed: 'YOLO مفعّل لهذه المحادثة',
    yoloOff: 'YOLO معطّل',
    yoloSystem: active => (active ? 'YOLO مفعّل لهذه الجلسة' : 'YOLO معطّل لهذه الجلسة'),
    yoloTitle: 'وضع YOLO',
    yoloToggleFailed: 'تعذّر تبديل YOLO',
    profileStatus: current =>
      `الملف الشخصي: ${current}. استخدم /profile <name> أو منتقي «جلسة جديدة» لبدء محادثة في ملف شخصي آخر.`,
    unknownProfile: 'ملف شخصي غير معروف',
    noProfileNamed: (target, available) => `لا يوجد ملف شخصي باسم «${target}». الملفات المتاحة: ${available}`,
    newChatsProfile: name => `ستستخدم المحادثات الجديدة الملف الشخصي ${name}.`,
    setProfileFailed: 'تعذّر تعيين الملف الشخصي',
    sttDisabled: 'تحويل الكلام إلى نص معطّل في الإعدادات.',
    stopFailed: 'فشل الإيقاف',
    regenerateFailed: 'فشلت إعادة التوليد',
    editFailed: 'فشل التحرير',
    editTurnUnavailable: 'لم يعد هذا الدور في سجل الخادم (ربما أُزيل بالضغط).',
    resumeFailed: 'فشل الاستئناف',
    readOnlyTranscriptTitle: 'فُتحت للقراءة فقط',
    readOnlyTranscriptBody:
      'لم تتبنَّ أي واجهة خلفية متصلة هذه المحادثة القديمة بعد، لذا فُتحت كسجل للقراءة فقط. محتواها سليم، والإرسال معطّل حتى تتبنّاها واجهة خلفية.',
    readOnlyTranscriptSendBlocked: 'هذه المحادثة مفتوحة كسجل للقراءة فقط — الإرسال معطّل.',
    resumeStrandedTitle: 'تعذّر تحميل هذه الجلسة',
    resumeStrandedBody:
      'فشل الاتصال بهذه الجلسة وتوقفت إعادة المحاولة التلقائية. تأكد من تشغيل البوابة، ثم حاول مجددا.',
    poolSlotTimeoutBody:
      'كل خانات الواجهات الخلفية المحلية للملفات الشخصية مشغولة. زِد «الواجهات الخلفية الجاهزة للروبوتات» من الإعدادات ← متقدم، أو أعد المحاولة بعد إخلاء واجهة خلفية خاملة.',
    poolSlotTimeoutOpenSettings: 'فتح الإعدادات المتقدمة',
    resumeRetry: 'إعادة المحاولة',
    nothingToBranch: 'لا يوجد ما يمكن تفريعه',
    branchNeedsChat: 'ابدأ محادثة أو استأنفها قبل التفريع.',
    sessionBusy: 'الجلسة مشغولة',
    sessionBusyQueuedCommand: 'الجلسة مشغولة — أُضيفت الرسالة إلى قائمة الانتظار وستُرسَل عند انتهاء الدور الحالي',
    sessionBusyInterruptCommand: 'الجلسة مشغولة — أوقف الرد الحالي (زر الإيقاف أو Esc)، ثم أرسل هذا الأمر',
    steerQueued: text => `تم التوجيه · أُضيف «${text}» إلى قائمة الانتظار وسيُرسل عند استدعاء الأداة التالي`,
    steerQueuedNextToolCall: 'تم توجيه استدعاء الأداة التالي',
    steerRejected: 'تعذّر التوجيه — لم يقبل الوكيل الإدخال',
    sessionTitleSet: (title, queued) => `تم تعيين عنوان الجلسة: ${title}${queued ? ' (سيُطبق بعد تهيئة الجلسة)' : ''}`,
    sessionTitleCleared: 'تم مسح عنوان الجلسة.',
    branchStopCurrent: 'أوقف الدور الحالي قبل التفريع',
    branchNoText: 'لا تحتوي هذه الرسالة على نص للتفريع منه.',
    branchTitle: n => `مسودة: فرع #${n}`,
    branchFailed: 'فشل التفريع',
    deleteFailed: 'فشل الحذف',
    archived: 'تمت الأرشفة',
    archiveFailed: 'فشلت الأرشفة',
    restored: 'تمت الاستعادة',
    unarchiveFailed: 'فشل إلغاء الأرشفة',
    cwdChangeFailed: 'فشل تغيير مجلد العمل',
    cwdStagedTitle: 'تم تجهيز مجلد العمل',
    cwdStagedMessage: 'أعد تشغيل الواجهة الخلفية لتطبيق سطح المكتب كي يسري تغيير مجلد العمل على هذه الجلسة النشطة.',
    modelSwitchFailed: 'فشل تبديل النموذج',
    hydrationSyncing: (profile: string) => `جارٍ مزامنة ${profile}\u2026`,
    sessionExported: 'تم تصدير الجلسة',
    sessionExportFailed: 'تعذّر تصدير الجلسة',
    imageSaved: 'تم حفظ الصورة',
    downloadStarted: 'بدأ التنزيل',
    restartToUseSaveImage: 'أعد تشغيل Hermes Desktop لاستخدام «حفظ الصورة».',
    restartToSaveImages: 'أعد تشغيل Hermes Desktop لحفظ الصور',
    imageDownloadFailed: 'فشل تنزيل الصورة',
    openImage: 'فتح الصورة',
    generatedImageAlt: 'صورة مولّدة',
    downloadImage: 'تنزيل الصورة',
    savingImage: 'جار حفظ الصورة',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
    resetZoom: 'إعادة تعيين التكبير',
    imagePreviewFailed: 'فشلت معاينة الصورة',
    imageAttach: 'إرفاق الصورة',
    imageWriteFailed: 'تعذّرت كتابة الصورة على القرص.',
    imageAttachFailed: 'فشل إرفاق الصورة',
    pastedContent: 'محتوى ملصق',
    pasteAttachFailed: 'تعذر إرفاق النص الملصق',
    attachImages: 'إرفاق الصور',
    clipboard: 'الحافظة',
    noClipboardImage: 'لا توجد صورة في الحافظة',
    clipboardPasteFailed: 'فشل اللصق من الحافظة',
    dropFiles: 'إفلات الملفات',
    handoff: {
      pickPlatform: 'اختر وجهة',
      success: platform => `تم التسليم إلى ${platform}. استأنف هنا في أي وقت.`,
      systemNote: platform => `↻ تم التسليم إلى ${platform} — استأنف هنا في أي وقت.`,
      failed: error => `فشل التسليم: ${error}`,
      timedOut: 'تعذّر على Hermes الوصول إلى اتصال المراسلة. شغّله من الإعدادات ← المراسلة، ثم أعد محاولة التسليم.',
      startMessaging: 'تشغيل المراسلة'
    },
    noPageAt: path => `لا توجد صفحة في ${path}`,
    logUnavailable: detail => `السجل غير متاح: ${detail}`,
    modelSwitchConfirmBody: 'يتطلب تبديل النموذج هذا تأكيدًا.',
    modelSwitchConfirmLabel: 'التبديل على أي حال',
    modelSwitchConfirmTitle: (model: string) => `التبديل إلى ${model}؟`,
    modelSwitchConfirmTitleFallback: 'تبديل النموذج؟',
    modelSwitchKeepLabel: 'الاحتفاظ بالنموذج الحالي',
    modelSwitchStaleNotice: 'تغيّر الاختيار — لم يتم تطبيق تبديل النموذج.',
    dropFailedItem: name => `تعذّر إرفاق ${name}`,
    dropFilesMore: (count: number) =>
      AR_PLURAL(count, {
        one: 'وملف آخر',
        two: 'وملفان آخران',
        few: `و${count} ملفات أخرى`,
        many: `و${count} ملفًا آخر`,
        other: `و${count} ملف آخر`
      }),
    attachRefusals: {
      folderDrop: (attach, folder) => `لا يمكن إرفاق المجلدات بإفلاتها. اختر ${attach} ← ${folder} بدلًا من ذلك.`,
      fileTooLarge: mib => `حجم الملف أكبر من ${mib} ميغابايت، وهو أقصى حجم ملف يمكن للمتصفح إرفاقه.`,
      imageTooLarge: mib => `حجم الصورة أكبر من ${mib} ميغابايت، وهو أقصى حجم صورة يمكن للمتصفح إرسالها.`,
      unsendableImage: 'لا يمكن إرفاق صور SVG وICO في المتصفح. أرفق صورة PNG أو JPEG أو GIF أو WebP أو BMP بدلًا منها.',
      uploadTooLarge: 'تعذّر رفع الملف (413): حجم الملف أكبر مما يقبله الخادم أو خادم وكيل أمامه',
      uploadFailed: status => `تعذّر رفع الملف (${status})`
    },
    attachFailed: 'تعذّر الإرفاق'
  },
  tips: {
    close: 'لا تعرض هذه النصيحة مرة أخرى',
    items: {
      'new-session': {
        title: 'ابدأ من جديد',
        text: 'كل محادثة جديدة لها سياقها وطرفيتها ومجلد عملها الخاص.'
      },
      skills: {
        title: 'علّمه مرة واحدة',
        text: 'المهارات مجلدات من التعليمات يحمّلها Hermes عندما يقتضي العمل ذلك.'
      },
      messaging: {
        title: 'Hermes بعيدًا عن مكتبك',
        text: 'اربطه بـ Telegram وDiscord وSlack وغيرها — الوكيل نفسه والذاكرة نفسها.'
      },
      artifacts: {
        title: 'كل ما صنعه Hermes',
        text: 'الصور والملفات والروابط من كل الجلسات، مفهرسة في مكان واحد.'
      },
      cron: {
        title: 'عمل يجري من تلقاء نفسه',
        text: 'جدوِل موجّهًا كل ساعة أو كل ليلة أو وفق تعبير cron.'
      },
      'command-palette': {
        title: 'صندوق واحد لكل شيء',
        text: 'الجلسات والإعدادات والمهارات والأوامر كلها في متناول لوحة الأوامر.'
      },
      profiles: {
        title: 'الملفات الشخصية منفصلة',
        text: 'كل واحد منها Hermes مستقل — مفاتيحه وذاكرته وجلساته الخاصة.'
      },
      'composer-mentions': {
        title: 'المرفقات والأوامر',
        text: 'اكتب @ لإحضار ملف إلى المحادثة، و / لتشغيل أمر.'
      },
      'right-pane': {
        title: 'لوحة العمل',
        text: 'الملفات والطرفية والمراجعة والمتصفح المدمج تتشارك اللوحة الجانبية.'
      },
      'local-runtime-update': {
        title: 'يتوفر تحديث للمحرك المحلي',
        text: 'حدّث المحرك الذي يشغّل نماذجك المحلية. قد تنقطع الطلبات المحلية الجارية.',
        action: 'التحديث الآن'
      }
    }
  },
  goalStatus: {
    standingGoal: 'الهدف الدائم',
    waitTargets: {
      session: id => `الجلسة ${id}`,
      pid: pid => `العملية ${pid}`,
      remaining: seconds => `${seconds} ث متبقية`,
      seconds: seconds => `${seconds} ث`
    },
    parkedWaitingOn: (target, reason, byJudge) =>
      `الهدف قيد الانتظار${byJudge ? ' (بقرار المُقيِّم)' : ''} — في انتظار ${target}: ${reason}`,
    parkedOnPid: (pid, reason) =>
      `الهدف قيد الانتظار — في انتظار العملية ${pid}${reason ? ` (${reason})` : ''}. تتوقف حلقة الهدف مؤقتًا حتى تنتهي العملية.`,
    parkedStatus: (reason, meta, goal) => `الهدف (قيد الانتظار: ${reason}، ${meta}): ${goal}`,
    parkedCountdownStatus: (seconds, reason, meta, goal) =>
      `الهدف (قيد الانتظار ${seconds} ث — ${reason}، ${meta}): ${goal}`,
    meta: {
      turns: (used, max) => `الأدوار ${used}/${max}`,
      subgoals: count =>
        AR_PLURAL(count, {
          one: 'هدف فرعي واحد',
          two: 'هدفان فرعيان',
          few: `${count} أهداف فرعية`,
          many: `${count} هدفًا فرعيًا`,
          other: `${count} هدف فرعي`
        }),
      contract: 'عقد',
      gates: count =>
        AR_PLURAL(count, {
          one: 'بوابة جودة واحدة',
          two: 'بوابتا جودة',
          few: `${count} بوابات جودة`,
          many: `${count} بوابة جودة`
        }),
      separator: '، '
    },
    set: (budget, goal) => `تم تعيين الهدف (الميزانية: ${turnCount(budget)}): ${goal}`,
    replacedPrevious: '(تم استبدال الهدف السابق)',
    previousWas: previous => `الهدف السابق: ${previous}`,
    contractLabel: 'عقد الإنجاز:',
    draftedContractLabel: 'مسودة عقد الإنجاز:',
    judgeTrailer: againstContract =>
      `بعد كل دور، يتحقق نموذج مُقيِّم مما إذا كان الهدف قد اكتمل${againstContract ? ' وفق العقد أعلاه' : ''}. يواصل Hermes العمل حتى يكتمل، أو توقفه مؤقتًا أو تمسحه، أو تنفد الميزانية. استخدم /goal status و/goal show و/goal pause و/goal resume و/goal clear.`,
    draftTightenHint:
      'لإحكام أي حقل، أعد تعيين الهدف بأسطر مضمّنة (مثل verify: <command>)، ثم /goal resume. استخدم /goal show للمراجعة.',
    draftFailed:
      'تعذّرت صياغة عقد (النموذج المساعد غير متاح) — يعمل كهدف حر الصياغة. ما زال المُقيِّم يتحقق بعد كل دور.',
    ignoredControlWords: rest =>
      `(تم تجاهل ${rest}: أمر التحكم لا يعيّن نص الهدف أبدًا — استخدم /goal -- <text> عندما يبدأ الهدف فعلًا بكلمة تحكم.)`,
    paused: goal => `الهدف متوقف مؤقتًا: ${goal}`,
    resumed: goal => `تم استئناف الهدف: ${goal}`,
    cleared: 'تم مسح الهدف.',
    noActiveGoal: 'لا يوجد هدف نشط.',
    noActiveGoalHint: 'لا يوجد هدف نشط. عيّن واحدًا عبر /goal <text>.',
    noGoalSet: 'لم يُعيَّن هدف.',
    noGoalToResume: 'لا يوجد هدف لاستئنافه.',
    waitBarrierCleared: 'تمت إزالة حاجز الانتظار — تُستأنف حلقة الهدف.',
    noWaitBarrier: 'لم يُعيَّن حاجز انتظار.',
    activeStatus: (meta, goal) => `الهدف (نشط، ${meta}): ${goal}`,
    pausedStatus: (meta, reason, goal) => `الهدف (متوقف مؤقتًا، ${meta}${reason ? ` — ${reason}` : ''}): ${goal}`,
    doneStatus: (meta, goal) => `اكتمل الهدف (${meta}): ${goal}`,
    noContract: '(لا يوجد عقد إنجاز — عيّنه عبر /goal draft <objective> أو بأسطر مضمّنة بصيغة حقل: قيمة)',
    noActiveGoalParen: '(لا يوجد هدف نشط)',
    continuing: (used, max, reason) => `المتابعة نحو الهدف (${used}/${max}): ${reason}`,
    achieved: reason => `تم تحقيق الهدف: ${reason}`,
    pausedBudget: (used, max, gateStillFailing) =>
      `الهدف متوقف مؤقتًا — الأدوار المستخدمة ${used}/${max}${gateStillFailing ? ' (ما زالت إحدى بوابات الجودة تفشل)' : ''}. استخدم /goal resume للمتابعة، أو /goal clear للإيقاف.`,
    pausedGatesNotRun: refusal =>
      `الهدف متوقف مؤقتًا — لم تُشغَّل بوابات الجودة: ${refusal}. أصلح مساحة العمل أو أزل البوابات عبر /goal gate remove، ثم /goal resume.`,
    pausedGateFailing: (retries, command, exitCode) =>
      `الهدف متوقف مؤقتًا — ما زالت بوابة الجودة تفشل بعد ${AR_PLURAL(retries, {
        one: 'محاولة إعادة واحدة',
        two: 'محاولتَي إعادة',
        few: `${retries} محاولات إعادة`,
        many: `${retries} محاولة إعادة`
      })}: $ ${command} (رمز الخروج ${exitCode}). أصلحها يدويًا أو أزلها عبر /goal gate remove، ثم /goal resume.`,
    pausedJudgeErrors: (turns, configPath) =>
      `الهدف متوقف مؤقتًا — أعادت واجهة API للمُقيِّم أخطاء (${turnCount(turns)}). تحقق من مزوّد goal_judge ومفتاحه في ${configPath}`,
    pausedJudgeUnparseable: (turns, configPath) =>
      `الهدف متوقف مؤقتًا — نموذج المُقيِّم (${turnCount(turns)}) لا يعيد حكم JSON المطلوب. وجّه المُقيِّم إلى نموذج أكثر صرامة في ${configPath}`,
    thenResume: 'ثم /goal resume للمتابعة.',
    unachievable: reason =>
      `حُكم بأن الهدف غير قابل للتحقيق — متوقف مؤقتًا: ${reason} أعد تحديد نطاقه عبر /goal <text>، أو تجاوز ذلك عبر /goal resume.`,
    gateAdded: (command, retries, timeout) =>
      `تمت إضافة بوابة جودة: $ ${command} (${AR_PLURAL(retries, {
        one: 'محاولة إعادة واحدة',
        two: 'محاولتا إعادة',
        few: `${retries} محاولات إعادة`,
        many: `${retries} محاولة إعادة`
      })}، المهلة ${timeout} ث). يجب أن تنجح قبل أن يكتمل الهدف.`,
    gateRemoved: command => `تمت إزالة بوابة الجودة: $ ${command}`,
    gatesCleared: count =>
      AR_PLURAL(count, {
        one: 'تم مسح بوابة جودة واحدة.',
        two: 'تم مسح بوابتَي جودة.',
        few: `تم مسح ${count} بوابات جودة.`,
        many: `تم مسح ${count} بوابة جودة.`
      }),
    noGates: '(لا توجد بوابات جودة — استخدم /goal gate add <command> لاشتراط واحدة)',
    gateListItem: (index, command, status) => `- ${index}. $ ${command}${status ? ` ${status}` : ''}`,
    gatePassing: '✓ ناجحة',
    gateFailing: (exitCode, attempt, maxRetries) =>
      `✗ فاشلة (رمز الخروج ${exitCode}، المحاولة ${attempt}/${maxRetries})`
  }
} satisfies Pick<
  TranslationOverrides,
  | 'timelineEvents'
  | 'quickEntry'
  | 'petOverlay'
  | 'composer'
  | 'statusStack'
  | 'prompts'
  | 'desktop'
  | 'tips'
  | 'goalStatus'
>
