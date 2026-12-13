import { AR_PLURAL } from './ar_plural'
import type { PortalUiCopy } from './types_portal_ui'

export const arPortalUi: PortalUiCopy = {
  directory: {
    yourAgents: 'وكلاؤك',
    aiAccountsKeys: 'حسابات ومفاتيح الذكاء الاصطناعي',
    aiAccountsKeysMeta: 'مشتركة بين جميع وكلائك. تُدار من الإعدادات.',
    openInSettings: 'فتح في الإعدادات'
  },
  avatar: {
    artworkTitle: 'العمل الفني',
    artworkDescription: 'اختر لهذا الوكيل واحدًا من 256 عملًا فنيًا بتقنية السيانوتايب ووضع القناع.',
    removePhoto: 'إزالة الصورة',
    invert: 'عكس',
    randomArtwork: 'عمل فني عشوائي',
    chooseArtwork: 'اختيار عمل فني',
    done: 'تم',
    uploadPhoto: 'رفع صورة',
    uploading: 'جارٍ الرفع…',
    couldNotSavePhoto: 'تعذّر حفظ هذه الصورة.'
  },
  sidebar: {
    activityNotifications: 'إشعارات النشاط',
    removeFromProject: 'إزالة من المشروع',
    removedFromProject: 'أُزيلت من المشروع.',
    movedToProject: name => `نُقلت إلى ${name}.`,
    newProject: 'مشروع جديد…',
    releaseToCollapse: 'أفلِت للطي'
  },
  background: {
    none: 'بلا خلفية',
    scrollLeft: 'تمرير الخلفيات لليسار',
    scrollRight: 'تمرير الخلفيات لليمين'
  },
  overview: {
    label: 'نظرة عامة',
    review: 'مراجعة',
    filesEmpty: 'تظهر ملفات هذه المحادثة هنا',
    status: {
      background: 'يعمل في الخلفية',
      'needs-you': 'بحاجة إليك',
      offline: 'غير متصل',
      ready: 'جاهز',
      'still-working': 'لا يزال يعمل',
      thinking: 'يفكر',
      working: 'يعمل'
    }
  },
  tabs: {
    moreTabs: count =>
      AR_PLURAL(count, {
        one: 'علامة تبويب أخرى',
        two: 'علامتا تبويب أخريان',
        few: `${count} علامات تبويب أخرى`,
        many: `${count} علامة تبويب أخرى`
      }),
    openInThisPanel: 'فتح في هذه اللوحة',
    browser: 'المتصفح',
    morePanelActions: 'المزيد من إجراءات اللوحة',
    closeToolTabs: 'إغلاق علامات تبويب الأدوات',
    scrollLeft: 'تمرير علامات التبويب لليسار',
    scrollRight: 'تمرير علامات التبويب لليمين'
  }
}
