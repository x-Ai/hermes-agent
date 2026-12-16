import { AR_PLURAL } from './ar_plural'
import type { BackupTransferTranslations } from './types_backup_transfer'

// الإعدادات ▸ النسخ الاحتياطي والنقل، يجمعها ar_settings.ts بوصفها `settings.backup`.
export const arBackupTransfer: BackupTransferTranslations = {
  intro: 'احفظ هذا الوكيل في ملف، أو انقله إلى وكيل على Hermes Cloud.',
  backupCommand: 'نسخ هذا الوكيل احتياطيًا',
  transferCommand: 'النقل إلى Hermes Cloud',
  backupTitle: 'نسخ هذا الوكيل احتياطيًا',
  backupHelp:
    'ملف واحد يضم كل شيء: كل ملفات التعريف والإعدادات والذاكرة والمهارات والجداول وسجل المحادثات والمفاتيح. احتفظ به سرًّا.',
  unavailableHere:
    'غير متاح لهذا الوكيل: إعداداته محفوظة في تهيئة عن بُعد بدلًا من ملف إعدادات على جهازه، والنسخ الاحتياطي والنقل ينسخان ذلك الملف.',
  backup: 'نسخ احتياطي',
  backupRunning: 'جارٍ النسخ الاحتياطي…',
  backupSaved: 'تم الحفظ.',
  backupKept: path => `محفوظ على الوكيل في ${path}`,
  backupFailed: 'لم يكتمل النسخ الاحتياطي',
  transferTitle: 'النقل إلى Hermes Cloud',
  transferHelp: 'استبدل وكيلًا على Hermes Cloud بهذا الوكيل. لن يتغير شيء على هذا الحاسوب.',
  signInTitle: 'تسجيل الدخول إلى Hermes Cloud',
  signInHelp: 'استخدم حساب Nous الذي تتبعه وكلاؤك السحابيون.',
  signIn: 'تسجيل الدخول',
  signInWebappHelp: 'سجّل الدخول إلى Nous Portal من الإعدادات ▸ المزوّدون، ثم عُد إلى هنا.',
  openProviders: 'فتح المزوّدين',
  pickOrg: 'اختر فريقًا',
  chooseAgent: 'اختر الوكيل السحابي الذي سيُستبدل',
  provisioning: 'جارٍ الإعداد…',
  down: 'غير متصل',
  noAgentsTitle: 'لا يوجد وكلاء سحابيون بعد',
  noAgentsHelp: 'أنشئ وكيلًا في Nous Portal، ثم عُد إلى هنا.',
  openPortal: 'فتح البوابة',
  newAgentTitle: 'وكيل سحابي جديد',
  newAgentHelp: 'أنشئ وكيلًا في Nous Portal، ثم عُد إلى هنا.',
  confirmTitle: agent => `هل تريد استبدال ${agent} بهذا الوكيل؟`,
  replacesTitle: 'ما يُستبدل على الوكيل السحابي',
  replaces: [
    'الذاكرة',
    'الشخصية',
    'المهارات',
    'المحادثات',
    'المهام المجدولة',
    'الإعدادات',
    'مفاتيح API وبيانات الدخول'
  ],
  keepsTitle: 'ما يحتفظ به الوكيل السحابي',
  keeps: ['تسجيل دخوله إلى Nous Portal', 'نموذجه ومزوّده', 'أدوات Hermes Cloud', 'إعدادات المجدول الخاصة به'],
  botNote: agent =>
    `تنتقل روبوتات المراسلة (Telegram وDiscord…) إلى ${agent} وهي متوقفة، فيظل هذا الحاسوب هو من يرد. حين تكون مستعدًا، حوّلها من صفحة المراسلة.`,
  undoNote: agent => `تُؤخذ نسخة احتياطية من ${agent} أولًا، لذا يمكنك التراجع.`,
  acknowledge: agent => `أفهم أن هذا سيستبدل ${agent}`,
  replace: agent => `استبدال ${agent}`,
  cancel: 'إلغاء',
  stepBackup: 'جارٍ نسخ هذا الوكيل احتياطيًا',
  stepUpload: 'جارٍ الرفع',
  stepRestore: agent => `جارٍ الاستعادة على ${agent}`,
  doneTitle: 'تم النقل',
  doneHelp: agent => `أصبح ${agent} هو هذا الوكيل الآن.`,
  botsOff: (bots, agent) =>
    `انتقلت ${bots} إلى ${agent} وهي متوقفة. حين تكون مستعدًا، حوّلها من صفحة المراسلة: أوقفها هنا وشغّلها هناك.`,
  routinesPaused: (count, agent) =>
    `${AR_PLURAL(count, {
      one: 'انتقلت مهمة مجدولة واحدة',
      two: 'انتقلت مهمتان مجدولتان',
      few: `انتقلت ${count} مهام مجدولة`,
      many: `انتقلت ${count} مهمة مجدولة`
    })} إلى ${agent} وهي متوقفة مؤقتًا، لذا لا يزال كلٌّ منها يعمل هنا فقط. حين تكون مستعدًا، انقلها من صفحة المهام المجدولة: أوقفها مؤقتًا هنا واستأنفها هناك.`,
  gatewayDown: agent =>
    `وصلت الملفات، لكن ${agent} لم يُعِد التشغيل، لذا فإن روبوتاته ومهامه المجدولة لا تعمل. أعد تشغيله من بوابة Hermes Cloud، أو شغّل عليه \`hermes gateway start\`.`,
  undo: 'تراجع',
  undoing: 'جارٍ التراجع…',
  openAgent: 'فتح الوكيل',
  undoneTitle: 'تم التراجع',
  undoneHelp: agent => `عاد ${agent} إلى حالته السابقة.`,
  startAgain: 'البدء من جديد',
  errorTitle: 'توقف النقل',
  partialHelp: agent => `ربما استُبدل ${agent} جزئيًا. يعيده التراجع إلى ما كان عليه قبل النقل.`,
  retry: 'إعادة المحاولة',
  restoreUnknown:
    'تعذّر التأكد من اكتمال الاستعادة. يظل الوكيل محجوزًا. يقرأ «تحقّق مجددًا» الحالة دون إعادة بدء الاستعادة.',
  sourceChanged: 'تغيّر عنوان المصدر أو تعذّر التحقق منه. ابدأ من جديد لتأكيد المصدر قبل النقل.'
}
