import { AR_PLURAL } from './ar_plural'
import type { BackupTransferTranslations } from './types_backup_transfer'

// الإعدادات ▸ النسخ الاحتياطي والنقل، يجمعها ar_settings.ts بوصفها `settings.backup`.
export const arBackupTransfer: BackupTransferTranslations = {
  intro: 'احفظ هذا الوكيل في ملف، أو انسخ وكلاءك إلى جهاز Hermes Cloud الخاص بك.',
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
  transferHelp:
    'انسخ وكلاءك إلى جهاز Hermes Cloud الخاص بك. ينضمّون إلى الوكلاء الموجودين هناك دون استبدال شيء، ولن يتغير شيء على هذا الحاسوب.',
  signInTitle: 'تسجيل الدخول إلى Hermes Cloud',
  signInHelp: 'استخدم حساب Nous الذي تتبعه وكلاؤك السحابيون.',
  signIn: 'تسجيل الدخول',
  allowAccessTitle: 'السماح بالوصول إلى أجهزة Hermes Cloud الخاصة بك',
  allowAccessHelp:
    'أنت مسجّل الدخول إلى Nous Portal. اسمح لـ Hermes هذا مرة واحدة بفتح أجهزة Hermes Cloud الخاصة بك، وستظهر هنا.',
  allowAccess: 'السماح بالوصول إلى أجهزة Hermes Cloud الخاصة بك',
  signInWebappHelp: 'سجّل الدخول إلى Nous Portal من الإعدادات ▸ المزوّدون، ثم عُد إلى هنا.',
  openProviders: 'فتح المزوّدين',
  pickOrg: 'اختر فريقًا',
  chooseAgent: 'اختر الجهاز السحابي',
  provisioning: 'جارٍ الإعداد…',
  down: 'غير متصل',
  noAgentsTitle: 'لا توجد أجهزة سحابية بعد',
  noAgentsHelp: 'أنشئ واحدًا في Nous Portal، ثم عُد إلى هنا.',
  openPortal: 'فتح البوابة',
  newAgentTitle: 'جهاز سحابي جديد',
  machinesNotListed: 'تعذّر عرض أجهزتك السحابية حتى الآن.',
  newAgentHelp: 'أنشئ واحدًا في Nous Portal، ثم عُد إلى هنا.',
  pitchTitle: 'لماذا الانتقال إلى Hermes Cloud؟',
  pitchPoints: [
    'يعمل دائمًا: يواصل وكلاؤك العمل والرد وتشغيل المهام الروتينية حتى عندما يكون هذا الحاسوب في وضع السكون أو مطفأً.',
    'سلس على تطبيق الجوال: تحدّث مع الوكلاء أنفسهم، مع سجلهم، من هاتفك.',
    'الوكلاء أنفسهم في كل مكان: سطح المكتب والويب والجوال تتصل كلها بمكان واحد.',
    'يبقى حاسوبك كما هو: هذا ينسخ وكلاءك ولا ينقلهم بعيدًا.'
  ],
  agentsTitle: 'الوكلاء المراد نسخهم',
  collision: (cloud, name) => `لدى ${cloud} وكيل باسم ${name} بالفعل. اختر اسمًا جديدًا لهذا الوكيل.`,
  invalidName: 'استخدم أحرفًا لاتينية صغيرة وأرقامًا و- و_ (وليس «default»).',
  duplicateName: 'وكيل آخر هنا سيأخذ هذا الاسم بالفعل.',
  renameLabel: agent => `اسم جديد لـ ${agent}`,
  copyAgents: (count, cloud) => `نسخ ${count} من الوكلاء إلى ${cloud}`,
  botNote: agent =>
    `تصل روبوتات المراسلة (Telegram وDiscord…) إلى ${agent} متوقفة وتصل المهام المجدولة موقوفة مؤقتًا، فيظل هذا الحاسوب هو من يرد. تبقى بيانات تسجيل الدخول هنا: سجّل الدخول مجددًا هناك.`,
  cancel: 'إلغاء',
  stepBackup: 'جارٍ حزم وكلائك',
  stepUpload: 'جارٍ الرفع',
  stepRestore: agent => `جارٍ إضافتهم على ${agent}`,
  doneTitle: 'تم النسخ',
  doneAgents: (count, cloud) => `أصبح ${count} من الوكلاء على ${cloud}، بجانب الموجودين هناك.`,
  signInsAgain: (providers, cloud) =>
    `سجّل الدخول مجددًا على ${cloud} إلى ${providers}: بيانات تسجيل الدخول لا تغادر هذا الحاسوب أبدًا.`,
  notAdded: (name, error) => `لم تتم الإضافة: ${name}. ${error}`,
  botsOff: (bots, agent) =>
    `انتقلت ${bots} إلى ${agent} وهي متوقفة. حين تكون مستعدًا، حوّلها من صفحة المراسلة: أوقفها هنا وشغّلها هناك.`,
  routinesPaused: (count, agent) =>
    `${AR_PLURAL(count, {
      one: 'وصلت مهمة مجدولة واحدة',
      two: 'وصلت مهمتان مجدولتان',
      few: `وصلت ${count} مهام مجدولة`,
      many: `وصلت ${count} مهمة مجدولة`
    })} إلى ${agent} وهي متوقفة مؤقتًا، لذا لا يزال كلٌّ منها يعمل هنا فقط. حين تكون مستعدًا، انقلها من صفحة المهام المجدولة: أوقفها مؤقتًا هنا واستأنفها هناك.`,
  undo: 'تراجع',
  undoing: 'جارٍ التراجع…',
  openAgent: 'فتح الوكيل',
  undoneTitle: 'تم التراجع',
  undoneHelp: agent => `أُزيل الوكلاء الذين أضافهم هذا النقل إلى ${agent}. لم يتغيّر شيء آخر هناك.`,
  startAgain: 'البدء من جديد',
  errorTitle: 'توقف النقل',
  sourceChanged: 'تغيّر عنوان المصدر أو تعذّر التحقق منه. ابدأ من جديد لتأكيد المصدر قبل النقل.',
  partialHelp: agent => `ربما يكون بعض الوكلاء قد أُضيفوا إلى ${agent} بالفعل. يزيل التراجع الوكلاء الذين أضافهم هذا النقل.`,
  retry: 'إعادة المحاولة'
}
