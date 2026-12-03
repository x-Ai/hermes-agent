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
import { arRuntime } from './ar_runtime'
import { arSettings } from './ar_settings'
import { defineLocale, type TranslationOverrides } from './define-locale'

export const arOverrides = {
  connectors: arConnectors.connectors,
  connectorsPage: arConnectorsPage,
  appTour: arAppTour,
  catalog: arCatalog,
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
  titlebar: arChrome.titlebar,
  keybinds: arChrome.keybinds,
  paletteCommands: arChrome.paletteCommands,
  timelineEvents: arChat.timelineEvents,
  runtimeErrors: arRuntime.runtimeErrors,
  sharedProviders: arRuntime.sharedProviders,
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
    ...arChat.composer,
    redirect: 'إعادة توجيه التشغيل الحالي',
    queueLostNote: 'فُقد الدور أثناء إعادة التشغيل',
    restoreImageDraft: 'استعادة مسودة الصورة',
    queueCancelFailed: 'تعذّر إزالة الدور المنتظر',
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
  ui: arCommon.ui
} satisfies TranslationOverrides

export const ar = defineLocale(arOverrides)
