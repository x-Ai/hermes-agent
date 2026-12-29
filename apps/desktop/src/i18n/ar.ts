import { arAppTour } from './ar_app_tour'
import { arArtifacts } from './ar_artifacts'
import { arAssistant } from './ar_assistant'
import { arBoot } from './ar_boot'
import { arCapabilities } from './ar_capabilities'
import { arCatalog } from './ar_catalog'
import { arChat } from './ar_chat'
import { arChrome } from './ar_chrome'
import { arCommandCenter } from './ar_command_center'
import { arCommon } from './ar_common'
import { arConnectors } from './ar_connectors'
import { arConnectorsPage } from './ar_connectors_page'
import { arDiagnostics } from './ar_diagnostics'
import { arFirstRun } from './ar_first_run'
import { arInbox } from './ar_inbox'
import { arPortalUi } from './ar_portal_ui'
import { arRuntime } from './ar_runtime'
import { arSettings } from './ar_settings'
import { defineLocale, type TranslationOverrides } from './define-locale'
import { portalComposerCopy } from './portal-composer-copy'
import { simplifiedAgentsCopy } from './simplified-agents'

export const arOverrides = {
  githubPrLink: {
    stateMerged: 'مدموج',
    stateOpen: 'مفتوح',
    stateDraft: 'مسودة',
    stateClosed: 'مغلق',
    branch: 'الفرع',
    privateRepo: 'مستودع خاص'
  },
  linearIssueLink: {
    stateTriage: 'الفرز',
    stateBacklog: 'قائمة الانتظار',
    stateUnstarted: 'للتنفيذ',
    stateStarted: 'قيد التنفيذ',
    stateCompleted: 'مكتمل',
    stateCanceled: 'ملغى',
    priorityUrgent: 'عاجل',
    priorityHigh: 'عالية',
    priorityMedium: 'متوسطة',
    priorityLow: 'منخفضة',
    priority: 'الأولوية',
    assignee: 'المكلّف',
    labels: 'التصنيفات'
  },
  simplifiedAgents: simplifiedAgentsCopy['ar'],
  chatAgentChip: {
    hideAgentName: 'إخفاء اسم الوكيل',
    showAgentName: 'إظهار اسم الوكيل'
  },
  connectors: arConnectors.connectors,
  connectorsPage: arConnectorsPage,
  appTour: arAppTour,
  catalog: {
    ...arCatalog,
    searchCategories: 'البحث في الفئات',
    noCategoryMatches: (query: string) => `لا توجد فئات تطابق «${query}».`,
    clearSearch: 'مسح البحث',
    showAllCategories: (count: number) => `عرض الكل (${count})`,
    relevance: 'الصلة',
    provider: {
      review: (action: string) => `مراجعة ${action}`,
      confirm: (action: string) => `تأكيد ${action}`,
      actions: { install: 'التثبيت', update: 'التحديث', uninstall: 'إلغاء التثبيت' },
      managed:
        'مثبّت من هذا المصدر. تتم مراجعة التحديث والإزالة أولًا؛ ويحدد المصدر كيفية التعامل مع التعديلات المحلية.',
      loading: 'جارٍ تحميل المصدر…',
      empty: 'لا توجد مهارات مطابقة في هذا المصدر.',
      signIn: 'سجّل الدخول عبر الإضافة المزوِّدة لتصفّح هذا المصدر.',
      unavailable: 'هذا المصدر غير متاح. مهاراتك المحلية لم تتغير.',
      incomplete: 'المراجعة غير مكتملة أو أن سياسة المزوِّد لا تسمح بالتأكيد.',
      changed: 'هذه المراجعة لم تعد حديثة. أغلقها واطلب مراجعة جديدة.',
      unknown: 'النتيجة غير معروفة بعد. استعد التأكيد الأصلي قبل بدء إجراء آخر.',
      recover: 'استعادة العملية الأصلية',
      setup: 'إرشادات إعداد فقط. التأكيد لا ينفّذ هذه التعليمات.',
      more: (source: string) => `تحميل المزيد من ${source}`,
      scanVerdict: 'نتيجة الفحص',
      verdicts: { safe: 'آمن', caution: 'تحذير', dangerous: 'خطير', unknown: 'غير معروف' },
      preview: 'معاينة المهارة',
      status: {
        not_installed: 'غير مثبّتة',
        installed: 'مثبّتة',
        removed: 'أُزيلت خارج هذا المصدر',
        unmanaged_local: 'نسخة محلية غير مُدارة',
        pending: 'العملية معلّقة',
        unavailable: 'المصدر غير متاح',
        unknown: 'النتيجة غير معروفة',
        completed: 'اكتملت',
        failed: 'رُفضت العملية'
      }
    }
  },
  sharedMetrics: arCommon.sharedMetrics,
  inbox: arInbox,
  sandbox: {
    starting: 'جارٍ تشغيل البيئة المعزولة…',
    stopping: 'جارٍ إيقاف البيئة المعزولة…',
    restarting: 'جارٍ إعادة تشغيل البيئة المعزولة…'
  },
  firstRun: arFirstRun,
  externalOpenFailed: arChrome.externalOpenFailed,
  skillDeepLink: arCapabilities.skillDeepLink,
  sessionImport: arConnectors.sessionImport,
  sendDiagnostics: arDiagnostics.sendDiagnostics,
  common: arCommon.common,
  media: arArtifacts.media,
  fileMenu: arChrome.fileMenu,
  boot: arBoot.boot,
  notifications: arDiagnostics.notifications,
  remoteDisplayBanner: arBoot.remoteDisplayBanner,
  billingBlock: arCommon.billingBlock,
  billingPage: arCommon.billingPage,
  butterbar: arBoot.butterbar,
  promptNotices: arBoot.promptNotices,
  keepAwakeOffer: arBoot.keepAwakeOffer,
  connectorOffer: arBoot.connectorOffer,
  freePlanLimit: arCommon.freePlanLimit,
  titlebar: arChrome.titlebar,
  keybinds: arChrome.keybinds,
  paletteCommands: arChrome.paletteCommands,
  timelineEvents: arChat.timelineEvents,
  runtimeErrors: arRuntime.runtimeErrors,
  sharedProviders: arRuntime.sharedProviders,
  providerAuthHealth: arRuntime.providerAuthHealth,
  portalUi: arPortalUi,
  findInPage: arChrome.findInPage,
  language: arSettings.language,
  quickEntry: arChat.quickEntry,
  petOverlay: arChat.petOverlay,
  settings: arSettings.settings,
  skills: arCapabilities.skills,
  starmap: arCapabilities.starmap,
  agents: arCapabilities.agents,
  commandCenter: arCommandCenter.commandCenter,
  messaging: arCommandCenter.messaging,
  webhooks: arConnectors.webhooks,
  profiles: arCommandCenter.profiles,
  modelAssignment: arSettings.modelAssignment,
  cron: arCommandCenter.cron,
  artifacts: arArtifacts.artifacts,
  artifactCard: arArtifacts.artifactCard,
  artifactPreview: arArtifacts.artifactPreview,
  sidebar: arChrome.sidebar,
  composer: {
    imageAttachmentLimit: limit => `يمكن أن تتضمن الرسالة ما يصل إلى ${limit} صور. أزِل الصور الزائدة وأرسل مرة أخرى.`,
    ...portalComposerCopy.ar,
    ...arChat.composer,
    redirect: 'إعادة توجيه التشغيل الحالي',
    queueLostNote: 'فُقد الدور أثناء إعادة التشغيل',
    workerChecking: 'جارٍ التحقق من التشغيل السابق',
    workerPaused: 'تم إيقاف المحادثة مؤقتًا. قد يكون التشغيل السابق مستمرًا.',
    workerStillPaused: 'لا تزال المحادثة متوقفة مؤقتًا. قد يكون التشغيل السابق مستمرًا.',
    workerCheckAgain: 'التحقق مجددًا',
    workerInspect: 'عرض التقدم',
    workerLeavePaused: 'الإبقاء على الإيقاف المؤقت',
    workerCheckFailed: 'تعذر التحقق من التشغيل السابق. لا تزال المحادثة متوقفة مؤقتًا.',
    workerNoProgress: 'لم يتم حفظ أي تقدم بعد.',
    workerReadFailed: 'تعذرت قراءة التقدم المحفوظ.',
    restoreImageDraft: 'استعادة مسودة الصورة',
    queueCancelFailed: 'تعذّر إزالة الدور المنتظر',
    steerAnsweredTitle: 'وصل التصحيح إلى الوكيل',
    steerAnsweredBody: 'انقطع الاتصال، لكن Hermes يُظهر أن الوكيل تلقّى تصحيحك وردّ بعده قبل انتهاء الدور. لم يُرسَل مرة أخرى — راجع الرد لتعرف إن كان قد أثّر.',
    steerUnansweredTitle: 'أُرسل التصحيح دون رد',
    steerUnansweredBody: 'أُرسل تصحيحك، لكن الدور انتهى قبل أن يردّ الوكيل عليه. لم يُرسَل مرة أخرى — تحقّق مما إذا كان قد أثّر قبل تكراره.',
    steerUnknownTitle: 'تعذّر تأكيد التصحيح',
    steerUnknownBody: 'انقطع الاتصال قبل أن يؤكد Hermes تصحيحك، ولا يمكن التحقق من وصوله. لم يُرسَل مرة أخرى — راجع المحادثة قبل تكراره.',
    steerRanSeparatelyTitle: 'أُرسل كرسالة مستقلة',
    steerRanSeparatelyBody: 'انقطع الاتصال قبل أن يوجّه Hermes تصحيحك إلى الدور الجاري، لذا شغّلته قائمة الانتظار كدور مستقل. لقد وصل ولن يُرسَل مرة أخرى — الرد موجود في المحادثة.',
    steerRanSeparatelyFailedTitle: 'أُرسل كرسالة مستقلة، لكنه فشل',
    steerRanSeparatelyFailedBody: 'انقطع الاتصال قبل أن يوجّه Hermes تصحيحك إلى الدور الجاري، لذا شغّلته قائمة الانتظار كدور مستقل، وانتهى ذلك الدور بخطأ. لقد وصل ولن يُرسَل مرة أخرى — راجع الخطأ في المحادثة.',
    queueLostDiscard: 'تجاهل',
    queueLostDiscardTip: 'أعادت البوابة التشغيل أثناء هذا الدور ولا يمكن إكماله. تجاهله لتستمر الأدوار المنتظرة خلفه.'
  },
  statusStack: arChat.statusStack,
  goalStatus: arChat.goalStatus,
  updates: arBoot.updates,
  install: arBoot.install,
  onboarding: arBoot.onboarding,
  freeTier: arBoot.freeTier,
  modelPicker: arSettings.modelPicker,
  modelVisibility: arSettings.modelVisibility,
  shell: arChrome.shell,
  rightSidebar: arChrome.rightSidebar,
  preview: arArtifacts.preview,
  interfaceMode: arSettings.interfaceMode,
  zones: arChrome.zones,
  contextMenu: arChrome.contextMenu,
  assistant: arAssistant.assistant,
  prompts: arChat.prompts,
  desktop: arChat.desktop,
  errors: arDiagnostics.errors,
  tips: arChat.tips,
  ui: arCommon.ui,
  pageDescriptions: {
    library: 'الصور والملفات والروابط التي أنشأها وكلاؤك أو حفظوها، في مكان واحد.',
    agent: 'ما يستطيع هذا الوكيل فعله، وما يعرفه، ومتى يعمل من تلقاء نفسه.',
    providers: 'خدمات الذكاء الاصطناعي التي تعمل عليها وكلاؤك. سجّل الدخول بحساب أو أضف مفتاحًا.',
    toolsKeys: 'مفاتيح تتيح لوكلائك استخدام أدوات خارجية، مثل البحث على الويب أو الصوت.',
    mainModel: 'النموذج الذي تبدأ به المحادثات الجديدة، والنماذج الاحتياطية إن فشل، ومدى عمق تفكيره.',
    behavior: 'كيف يتحدث إليك وكلاؤك وما يعرضونه في المحادثة.',
    projectsDiscovery: 'حيث يعمل وكلاؤك على هذا الكمبيوتر، والمجلدات التي يفحصها Hermes بحثًا عن المشاريع.'
  },
  gatewayAutostart: {
    sectionTitle: 'بدء التشغيل',
    title: 'تشغيل Hermes في الخلفية عند تسجيل الدخول',
    tooltip:
      'تعمل الإجراءات الروتينية واتصالات الهاتف دون فتح التطبيق. إذا كان هذا الخيار متوقفًا، فافتح Hermes بعد تسجيل الدخول لاستخدامها.',
    changeLater: 'يمكنك تغيير ذلك في أي وقت من الإعدادات ← البوابة.',
    infoLabel: 'حول تشغيل Hermes في الخلفية',
    status: {
      updating: 'جارٍ التحديث…',
      activeLaunchd: 'نشط · LaunchAgent في macOS',
      activeSystemd: 'نشط · خدمة مستخدم systemd',
      activeWindows: 'نشط · بدء التشغيل عند تسجيل الدخول في Windows',
      activeGeneric: 'نشط · خدمة تسجيل الدخول مثبّتة'
    },
    applyFailed: 'تعذّر تفعيل التشغيل في الخلفية. يمكنك تغيير ذلك لاحقًا من الإعدادات.',
    loadFailed: 'تعذّرت قراءة إعداد التشغيل في الخلفية',
    saveFailed: 'تعذّر تغيير إعداد التشغيل في الخلفية',
    unavailable: {
      managed: 'تُدير إعدادات نظامك هذا الخيار، لذا لا يستطيع Hermes تغييره من هنا.',
      aliasUnavailable:
        'فعّل الاسم المستعار لتنفيذ تطبيق Hermes من إعدادات Windows ← التطبيقات ← إعدادات التطبيقات المتقدمة ← الأسماء المستعارة لتنفيذ التطبيقات، ثم حاول مجددًا.',
      container: 'غير متاح عندما يعمل Hermes داخل حاوية.',
      unsupported: 'لا يستطيع هذا الحاسوب تشغيل Hermes في الخلفية عند تسجيل الدخول.'
    }
  }
} satisfies TranslationOverrides

export const ar = defineLocale(arOverrides)
