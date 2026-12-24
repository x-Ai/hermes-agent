/**
 * The update hand-off report's copy (update-handoff-report.ts) in the language the renderer announces
 * over `hermes:app-locale` (app-locale.ts). The dialogs are native message boxes drawn at boot, so the
 * React catalogs never reach them; English stays byte-identical to the former literals. Every table
 * labels its single button itself: with none, macOS draws its own OK, which reads 好 under a Chinese
 * system.
 *
 * A manual result's body is the updater's own English (scripts/desktop-update/posix.sh `DONE_NOTE`,
 * windows.ps1 `Add-Followup`). It is translated phrase by phrase from UPDATER_PHRASES; a message
 * holding any phrase the table does not know (an upstream rewording, a new step) stays whole English
 * rather than half translated.
 */
import { type MainCopyLocale, resolveMainCopyLocale } from './app-locale'
import { ROLLBACK_GUIDE, UPDATES_GUIDE, type UpdateStopExplanation } from './update-stop-remedy'

type TranslatedLocale = Exclude<MainCopyLocale, 'en'>

export interface ReleaseHolderCopy {
  message: (names: string) => string
  detail: (listed: string, action: string, details: string) => string
  /** Stands in for a holder's program path when Windows would not reveal it. */
  closeYourself: string
  actionClosable: string
  actionManual: string
  closeAndRetry: (names: string) => string
  notNow: string
}

export interface UpdateHandoffCopy {
  title: string
  ok: string
  warningsMessage: string
  /** Follows the raw warning lines. */
  warningsRetry: string
  manualMessage: string
  failedMessage: string
  failedDetail: string
  /** Labels the updater's raw message under a failure. */
  details: (raw: string) => string
  /** [retry, open log, close] for a failure the update may get past. */
  retryButtons: readonly [string, string, string]
  /** [update settings, open log, close] for a refusal retrying cannot change. */
  refusedButtons: readonly [string, string, string]
  /** A recorded stop's explanation by `stop_class`; English reads update-stop-remedy.ts's own. */
  stops: Readonly<Record<string, UpdateStopExplanation>>
  holders: ReleaseHolderCopy
}

export const UPDATE_HANDOFF_COPY: Record<MainCopyLocale, UpdateHandoffCopy> = {
  en: {
    title: 'Hermes update',
    ok: 'OK',
    warningsMessage: 'Hermes updated, but some follow-up steps need another try',
    warningsRetry: 'Hermes retries them on the next launch or the next update.',
    manualMessage: 'The update finished, but needs one more step',
    failedMessage: "Hermes couldn't finish updating",
    failedDetail:
      "You're still on the previous version and can keep using it. Try the update again, or open the update log to report the problem.",
    details: raw => `Details: ${raw}`,
    retryButtons: ['Try again', 'Open log', 'Close'],
    refusedButtons: ['Update settings', 'Open log', 'Close'],
    stops: {},
    holders: {
      message: names => `${names} is blocking the Desktop app update`,
      detail: (listed, action, details) =>
        `Hermes updated, but Windows would not replace the Desktop app because this program, which is not part of Hermes, is using its folder:\n\n${listed}\n\n` +
        `${action}\n\nDetails: ${details}`,
      closeYourself: 'Close this one yourself (Task Manager).',
      actionClosable:
        'Hermes did not close it. Close it and retry the update now, or keep using the current app and update later.',
      actionManual: 'Hermes cannot close it. Close it yourself (Task Manager), then run the update again.',
      closeAndRetry: names => `Close ${names} and retry`,
      notNow: 'Not now'
    }
  },
  zh: {
    title: 'Hermes 更新',
    ok: '确定',
    warningsMessage: 'Hermes 已更新，但部分后续步骤需要重试',
    warningsRetry: 'Hermes 会在下次启动或下次更新时重试',
    manualMessage: '更新已完成，但还需要一步',
    failedMessage: 'Hermes 未能完成更新',
    failedDetail: '你仍在使用之前的版本，可以继续使用，请重试更新，或打开更新日志报告问题',
    details: raw => `详情：${raw}`,
    retryButtons: ['重试', '打开日志', '关闭'],
    refusedButtons: ['更新设置', '打开日志', '关闭'],
    stops: {
      downgrade_refused: {
        message: 'Hermes 保留了你的安装：提供的版本比当前版本旧',
        detail:
          '更新器拒绝把此安装退回到它提供的版本，因为该版本早于你的会话存储已在使用的网关运行时，不支持降级，也没有做任何更改，你仍在使用原来的版本\n\n' +
          `若要跟随此检出而非发布渠道，请运行 \`hermes update --set-channel main\`，或在“关于 ▸ 更新”中选择渠道\n\n${UPDATES_GUIDE}`
      },
      incompatible_saved_state: {
        message: 'Hermes 保留了你的安装：目标版本无法读取已保存的状态',
        detail:
          '更新器拒绝迁移此安装，因为至少有一个配置档含有目标版本不支持的已保存状态功能，没有做任何更改，你仍在使用原来的版本\n\n' +
          `打开更新日志查看受影响的配置档和阻止更新的功能，先完成或清除这些工作，在“关于 ▸ 更新”中选择匹配的渠道，或恢复更改前创建的快照\n\n${ROLLBACK_GUIDE}`
      },
      state_compat_unverified: {
        message: 'Hermes 保留了你的安装：无法验证已保存状态的兼容性',
        detail:
          '更新器在更改此安装前停下了，因为它无法检查某个配置档的状态数据库或目标版本来验证已保存状态的兼容性，没有做任何更改，你仍在使用原来的版本\n\n' +
          `打开更新日志（或运行 \`hermes update --check-state-compat\` 检查本地配置档数据库）查看具体错误，解决后再重试或在“关于 ▸ 更新”中选择渠道\n\n${ROLLBACK_GUIDE}`
      }
    },
    holders: {
      message: names => `${names} 正在阻止桌面应用更新`,
      detail: (listed, action, details) =>
        `Hermes 已更新，但 Windows 无法替换桌面应用，因为这个不属于 Hermes 的程序正在使用它的文件夹：\n\n${listed}\n\n${action}\n\n详情：${details}`,
      closeYourself: '请自行关闭它（任务管理器）',
      actionClosable: 'Hermes 没有关闭它，你可以关闭它并立即重试更新，或继续使用当前应用稍后再更新',
      actionManual: 'Hermes 无法关闭它，请自行关闭（任务管理器），然后重新运行更新',
      closeAndRetry: names => `关闭 ${names} 并重试`,
      notNow: '暂不'
    }
  },
  'zh-hant': {
    title: 'Hermes 更新',
    ok: '確定',
    warningsMessage: 'Hermes 已更新，但部分後續步驟需要重試',
    warningsRetry: 'Hermes 會在下次啟動或下次更新時重試。',
    manualMessage: '更新已完成，但還需要一個步驟',
    failedMessage: 'Hermes 無法完成更新',
    failedDetail: '你仍在使用先前的版本，可以繼續使用。請重試更新，或開啟更新記錄回報問題。',
    details: raw => `詳細資訊：${raw}`,
    retryButtons: ['重試', '開啟記錄', '關閉'],
    refusedButtons: ['更新設定', '開啟記錄', '關閉'],
    stops: {
      downgrade_refused: {
        message: 'Hermes 保留了你的安裝：提供的版本比目前的版本舊',
        detail:
          '更新程式拒絕將此安裝退回到它提供的版本，因為該版本早於你的工作階段儲存區已在使用的閘道執行環境。不支援降級，也沒有做任何變更：你仍在使用原本的版本。\n\n' +
          `若要跟隨此簽出而非發行管道，請執行 \`hermes update --set-channel main\`，或在「關於 ▸ 更新」中選擇管道。\n\n${UPDATES_GUIDE}`
      },
      incompatible_saved_state: {
        message: 'Hermes 保留了你的安裝：目標版本無法讀取已儲存的狀態',
        detail:
          '更新程式拒絕遷移此安裝，因為至少有一個設定檔含有目標版本不支援的已儲存狀態功能。沒有做任何變更：你仍在使用原本的版本。\n\n' +
          `請開啟更新記錄查看受影響的設定檔與阻擋更新的功能。請先完成或清除這些工作，在「關於 ▸ 更新」中選擇相符的管道，或還原變更前建立的快照。\n\n${ROLLBACK_GUIDE}`
      },
      state_compat_unverified: {
        message: 'Hermes 保留了你的安裝：無法驗證已儲存狀態的相容性',
        detail:
          '更新程式在變更此安裝前停止，因為它無法檢查某個設定檔的狀態資料庫或目標版本，因此無法驗證已儲存狀態的相容性。沒有做任何變更：你仍在使用原本的版本。\n\n' +
          `請開啟更新記錄（或執行 \`hermes update --check-state-compat\` 檢查本機設定檔資料庫）查看確切的錯誤，先解決後再重試，或在「關於 ▸ 更新」中選擇管道。\n\n${ROLLBACK_GUIDE}`
      }
    },
    holders: {
      message: names => `${names} 正在阻擋桌面應用程式更新`,
      detail: (listed, action, details) =>
        `Hermes 已更新，但 Windows 無法取代桌面應用程式，因為這個不屬於 Hermes 的程式正在使用其資料夾：\n\n${listed}\n\n${action}\n\n詳細資訊：${details}`,
      closeYourself: '請自行關閉它（工作管理員）。',
      actionClosable: 'Hermes 沒有關閉它。你可以關閉它並立即重試更新，或繼續使用目前的應用程式，稍後再更新。',
      actionManual: 'Hermes 無法關閉它。請自行關閉（工作管理員），然後再次執行更新。',
      closeAndRetry: names => `關閉 ${names} 並重試`,
      notNow: '暫不'
    }
  },
  ja: {
    title: 'Hermes の更新',
    ok: 'OK',
    warningsMessage: 'Hermes は更新されましたが、一部の後続手順を再試行する必要があります',
    warningsRetry: '次回の起動時または次回の更新時に Hermes が再試行します。',
    manualMessage: '更新は完了しましたが、もう 1 つ手順が必要です',
    failedMessage: 'Hermes の更新を完了できませんでした',
    failedDetail:
      '以前のバージョンのままなので、引き続き使用できます。更新をもう一度試すか、更新ログを開いて問題を報告してください。',
    details: raw => `詳細：${raw}`,
    retryButtons: ['再試行', 'ログを開く', '閉じる'],
    refusedButtons: ['更新設定', 'ログを開く', '閉じる'],
    stops: {
      downgrade_refused: {
        message: 'Hermes はインストールを維持しました：提示されたリリースの方が古いためです',
        detail:
          '提示されたリリースは、セッションストアがすでに使用しているゲートウェイランタイムより前のものなので、更新ツールはこのインストールをそのリリースに戻すことを拒否しました。ダウングレードはサポートされておらず、何も変更されていません。以前のバージョンのままです。\n\n' +
          `リリースチャンネルではなくこのチェックアウトに従うには、\`hermes update --set-channel main\` を実行するか、「情報 ▸ 更新」でチャンネルを選んでください。\n\n${UPDATES_GUIDE}`
      },
      incompatible_saved_state: {
        message: 'Hermes はインストールを維持しました：対象リリースは保存済みの状態を読み取れません',
        detail:
          '少なくとも 1 つのプロファイルに対象リリースが対応していない保存済み状態の機能が含まれているため、更新ツールはこのインストールの移行を拒否しました。何も変更されていません。以前のバージョンのままです。\n\n' +
          `更新ログを開いて、影響を受けるプロファイルと妨げになっている機能を確認してください。先にその作業を完了するか消去し、「情報 ▸ 更新」で対応するチャンネルを選ぶか、変更前に作成したスナップショットを復元してください。\n\n${ROLLBACK_GUIDE}`
      },
      state_compat_unverified: {
        message: 'Hermes はインストールを維持しました：保存済み状態の互換性を確認できませんでした',
        detail:
          'プロファイルの状態データベースまたは対象リリースを検査できず、保存済み状態の互換性を確認できなかったため、更新ツールはこのインストールを変更する前に停止しました。何も変更されていません。以前のバージョンのままです。\n\n' +
          `更新ログを開いて（またはローカルのプロファイルデータベースを確認するために \`hermes update --check-state-compat\` を実行して）正確なエラーを確認し、解決してから再試行するか、「情報 ▸ 更新」でチャンネルを選んでください。\n\n${ROLLBACK_GUIDE}`
      }
    },
    holders: {
      message: names => `${names} がデスクトップアプリの更新を妨げています`,
      detail: (listed, action, details) =>
        `Hermes は更新されましたが、Hermes の一部ではない次のプログラムがフォルダーを使用しているため、Windows がデスクトップアプリを置き換えませんでした：\n\n${listed}\n\n${action}\n\n詳細：${details}`,
      closeYourself: 'これは自分で閉じてください（タスク マネージャー）。',
      actionClosable:
        'Hermes はこのプログラムを閉じていません。閉じて今すぐ更新を再試行するか、現在のアプリを使い続けて後で更新してください。',
      actionManual:
        'Hermes はこのプログラムを閉じられません。自分で閉じてから（タスク マネージャー）、もう一度更新を実行してください。',
      closeAndRetry: names => `${names} を閉じて再試行`,
      notNow: '今はしない'
    }
  },
  ru: {
    title: 'Обновление Hermes',
    ok: 'OK',
    warningsMessage: 'Hermes обновлён, но некоторые последующие шаги нужно повторить',
    warningsRetry: 'Hermes повторит их при следующем запуске или следующем обновлении.',
    manualMessage: 'Обновление завершено, но нужен ещё один шаг',
    failedMessage: 'Hermes не удалось завершить обновление',
    failedDetail:
      'У вас по-прежнему предыдущая версия, и ею можно пользоваться дальше. Попробуйте обновить ещё раз или откройте журнал обновления, чтобы сообщить о проблеме.',
    details: raw => `Подробности: ${raw}`,
    retryButtons: ['Попробовать снова', 'Открыть журнал', 'Закрыть'],
    refusedButtons: ['Настройки обновлений', 'Открыть журнал', 'Закрыть'],
    stops: {
      downgrade_refused: {
        message: 'Hermes сохранил вашу установку: предложенный выпуск старше неё',
        detail:
          'Программа обновления отказалась вернуть эту установку к предложенному выпуску, потому что он старше среды выполнения шлюза, которую уже используют ваши хранилища сеансов. Понижение версии не поддерживается, и ничего не изменилось: у вас та же версия, что и была.\n\n' +
          `Чтобы следовать этой рабочей копии, а не каналу выпусков, выполните \`hermes update --set-channel main\` или выберите канал в разделе «О программе ▸ Обновления».\n\n${UPDATES_GUIDE}`
      },
      incompatible_saved_state: {
        message: 'Hermes сохранил вашу установку: целевой выпуск не может прочитать сохранённое состояние',
        detail:
          'Программа обновления отказалась переносить эту установку, потому что хотя бы один профиль содержит функции сохранённого состояния, которые целевой выпуск не поддерживает. Ничего не изменилось: у вас та же версия, что и была.\n\n' +
          `Откройте журнал обновления, чтобы увидеть затронутый профиль и блокирующие функции. Сначала завершите или очистите эту работу, выберите подходящий канал в разделе «О программе ▸ Обновления» или восстановите снимок, сделанный до изменения.\n\n${ROLLBACK_GUIDE}`
      },
      state_compat_unverified: {
        message: 'Hermes сохранил вашу установку: не удалось проверить совместимость сохранённого состояния',
        detail:
          'Программа обновления остановилась, не изменив эту установку: ей не удалось проверить базу состояния профиля или целевой выпуск, чтобы убедиться в совместимости сохранённого состояния. Ничего не изменилось: у вас та же версия, что и была.\n\n' +
          `Откройте журнал обновления (или выполните \`hermes update --check-state-compat\`, чтобы проверить локальные базы профилей), найдите точную ошибку и устраните её, прежде чем повторять попытку или выбирать канал в разделе «О программе ▸ Обновления».\n\n${ROLLBACK_GUIDE}`
      }
    },
    holders: {
      message: names => `${names} блокирует обновление приложения`,
      detail: (listed, action, details) =>
        `Hermes обновлён, но Windows не заменила приложение, потому что его папку использует эта программа, не входящая в Hermes:\n\n${listed}\n\n${action}\n\nПодробности: ${details}`,
      closeYourself: 'Закройте её сами (Диспетчер задач).',
      actionClosable:
        'Hermes не закрыл её. Закройте её и повторите обновление сейчас или продолжайте пользоваться текущим приложением и обновитесь позже.',
      actionManual: 'Hermes не может её закрыть. Закройте её сами (Диспетчер задач), затем снова запустите обновление.',
      closeAndRetry: names => `Закрыть ${names} и повторить`,
      notNow: 'Не сейчас'
    }
  },
  ar: {
    title: 'تحديث Hermes',
    ok: 'حسنًا',
    warningsMessage: 'تم تحديث Hermes، لكن بعض خطوات المتابعة تحتاج إلى محاولة أخرى',
    warningsRetry: 'سيعيد Hermes محاولتها عند التشغيل التالي أو التحديث التالي.',
    manualMessage: 'اكتمل التحديث، لكنه يحتاج إلى خطوة أخرى',
    failedMessage: 'تعذر على Hermes إكمال التحديث',
    failedDetail:
      'لا تزال على الإصدار السابق ويمكنك مواصلة استخدامه. أعد محاولة التحديث، أو افتح سجل التحديث للإبلاغ عن المشكلة.',
    details: raw => `التفاصيل: ${raw}`,
    retryButtons: ['إعادة المحاولة', 'فتح السجل', 'إغلاق'],
    refusedButtons: ['إعدادات التحديث', 'فتح السجل', 'إغلاق'],
    stops: {
      downgrade_refused: {
        message: 'أبقى Hermes على تثبيتك: الإصدار المعروض أقدم منه',
        detail:
          'رفضت أداة التحديث إرجاع هذا التثبيت إلى الإصدار الذي عرضته، لأن ذلك الإصدار أقدم من بيئة تشغيل البوابة التي تستخدمها مخازن جلساتك بالفعل. الرجوع إلى إصدار أقدم غير مدعوم، ولم يتغير شيء: لا تزال على الإصدار الذي كان لديك.\n\n' +
          `لمتابعة هذه النسخة المسحوبة بدلًا من قناة الإصدارات، شغّل \`hermes update --set-channel main\`، أو اختر قناة من حول ▸ التحديثات.\n\n${UPDATES_GUIDE}`
      },
      incompatible_saved_state: {
        message: 'أبقى Hermes على تثبيتك: لا يستطيع الإصدار المستهدف قراءة الحالة المحفوظة',
        detail:
          'رفضت أداة التحديث نقل هذا التثبيت لأن ملفًا شخصيًا واحدًا على الأقل يحتوي على ميزات حالة محفوظة لا يدعمها الإصدار المستهدف. لم يتغير شيء: لا تزال على الإصدار الذي كان لديك.\n\n' +
          `افتح سجل التحديث لمعرفة الملف الشخصي المتأثر والميزات التي تمنع التحديث. أنهِ هذا العمل أو امسحه أولًا، أو اختر قناة مطابقة من حول ▸ التحديثات، أو استعد لقطة أُخذت قبل التغيير.\n\n${ROLLBACK_GUIDE}`
      },
      state_compat_unverified: {
        message: 'أبقى Hermes على تثبيتك: تعذّر التحقق من توافق الحالة المحفوظة',
        detail:
          'توقفت أداة التحديث قبل تغيير هذا التثبيت لأنها لم تتمكن من فحص قاعدة بيانات حالة ملف شخصي أو الإصدار المستهدف للتحقق من توافق الحالة المحفوظة. لم يتغير شيء: لا تزال على الإصدار الذي كان لديك.\n\n' +
          `افتح سجل التحديث (أو شغّل \`hermes update --check-state-compat\` لفحص قواعد بيانات الملفات الشخصية المحلية) لمعرفة الخطأ بالتحديد، ثم عالجه قبل إعادة المحاولة أو اختيار قناة من حول ▸ التحديثات.\n\n${ROLLBACK_GUIDE}`
      }
    },
    holders: {
      message: names => `${names} يمنع تحديث تطبيق سطح المكتب`,
      detail: (listed, action, details) =>
        `تم تحديث Hermes، لكن Windows لم يستبدل تطبيق سطح المكتب لأن هذا البرنامج، وهو ليس جزءًا من Hermes، يستخدم مجلده:\n\n${listed}\n\n${action}\n\nالتفاصيل: ${details}`,
      closeYourself: 'أغلق هذا البرنامج بنفسك (مدير المهام).',
      actionClosable: 'لم يغلقه Hermes. أغلقه وأعد محاولة التحديث الآن، أو واصل استخدام التطبيق الحالي وحدّث لاحقًا.',
      actionManual: 'لا يستطيع Hermes إغلاقه. أغلقه بنفسك (مدير المهام)، ثم شغّل التحديث مرة أخرى.',
      closeAndRetry: names => `إغلاق ${names} وإعادة المحاولة`,
      notNow: 'ليس الآن'
    }
  }
}

export function updateHandoffCopy(id: unknown): UpdateHandoffCopy {
  return UPDATE_HANDOFF_COPY[resolveMainCopyLocale(id)]
}

interface UpdaterPhrase {
  /** The updater's English, matched where the previous phrase ended (sticky). */
  english: RegExp
  /** Opens a clause ("Hermes was updated, but …"): the next phrase follows it with no joiner. */
  lead?: true
  text: Record<TranslatedLocale, (...captures: string[]) => string>
}

// Between two phrases: zh carries no 。, zh-hant and ja end each phrase with one.
const PHRASE_JOINER: Record<TranslatedLocale, string> = { zh: '，', 'zh-hant': '', ja: '', ru: ' ', ar: ' ' }

// windows.ps1 quotes commands ('hermes update', `hermes gateway start --all`); posix.sh does not.
// Owed steps are space-separated (posix.sh) or comma-separated (windows.ps1) step ids.
const UPDATER_PHRASES: readonly UpdaterPhrase[] = [
  {
    english: /Hermes was updated, but /y,
    lead: true,
    text: {
      zh: () => 'Hermes 已更新，但',
      'zh-hant': () => 'Hermes 已更新，但',
      ja: () => 'Hermes は更新されましたが、',
      ru: () => 'Hermes обновлён, но ',
      ar: () => 'تم تحديث Hermes، لكن '
    }
  },
  {
    // windows.ps1 joins its follow-up clauses with " Also, ".
    english: /Also, /y,
    lead: true,
    text: {
      zh: () => '此外',
      'zh-hant': () => '此外，',
      ja: () => 'また、',
      ru: () => 'Кроме того, ',
      ar: () => 'كذلك، '
    }
  },
  {
    english:
      /some follow-up steps did not finish \(([^)]+)\)\. The next launch or '?hermes update'? retries them; the update log has the details\./y,
    text: {
      zh: steps => `部分后续步骤未完成（${steps}），下次启动或运行 hermes update 时会重试，详情见更新日志`,
      'zh-hant': steps =>
        `部分後續步驟未完成（${steps}）。下次啟動或執行 hermes update 時會重試；詳細資訊請見更新記錄。`,
      ja: steps =>
        `一部の後続手順が完了しませんでした（${steps}）。次回の起動時または hermes update で再試行されます。詳細は更新ログで確認できます。`,
      ru: steps =>
        `некоторые последующие шаги не завершились (${steps}). Следующий запуск или hermes update повторит их; подробности — в журнале обновления.`,
      ar: steps =>
        `لم تكتمل بعض خطوات المتابعة (${steps}). سيعيد التشغيل التالي أو الأمر hermes update محاولتها، والتفاصيل في سجل التحديث.`
    }
  },
  {
    english: /Run '?hermes gateway restart'? to move the messaging gateway onto the new code now\./y,
    text: {
      zh: () => '运行 hermes gateway restart 可立即让消息网关切换到新代码',
      'zh-hant': () => '執行 hermes gateway restart 即可立即讓訊息閘道改用新程式碼。',
      ja: () =>
        'hermes gateway restart を実行すると、メッセージングゲートウェイを今すぐ新しいコードに切り替えられます。',
      ru: () => 'Выполните hermes gateway restart, чтобы прямо сейчас перевести шлюз сообщений на новый код.',
      ar: () => 'شغّل hermes gateway restart لنقل بوابة المراسلة إلى الشيفرة الجديدة الآن.'
    }
  },
  {
    english: /Follow-up steps still owed: ([A-Za-z0-9_]+(?:,? [A-Za-z0-9_]+)*)\./y,
    text: {
      zh: steps => `仍待完成的后续步骤：${steps}`,
      'zh-hant': steps => `仍待完成的後續步驟：${steps}。`,
      ja: steps => `未完了の後続手順：${steps}。`,
      ru: steps => `Ещё не выполнены последующие шаги: ${steps}.`,
      ar: steps => `خطوات المتابعة التي لم تكتمل بعد: ${steps}.`
    }
  },
  {
    english:
      /the Desktop app could not be rebuilt, so it still runs its old build\. Run '?hermes desktop --force-build'? in a terminal to rebuild it; the update log has the build error\./y,
    text: {
      zh: () =>
        '桌面应用无法重新构建，仍在运行旧构建，请在终端运行 hermes desktop --force-build 重新构建，构建错误见更新日志',
      'zh-hant': () =>
        '桌面應用程式無法重新建置，因此仍在執行舊的建置。請在終端機執行 hermes desktop --force-build 重新建置；建置錯誤請見更新記錄。',
      ja: () =>
        'デスクトップアプリを再ビルドできなかったため、古いビルドのまま動作しています。ターミナルで hermes desktop --force-build を実行して再ビルドしてください。ビルドエラーは更新ログで確認できます。',
      ru: () =>
        'приложение не удалось пересобрать, поэтому работает его старая сборка. Выполните hermes desktop --force-build в терминале, чтобы пересобрать его; ошибка сборки — в журнале обновления.',
      ar: () =>
        'تعذرت إعادة بناء تطبيق سطح المكتب، لذا لا يزال يعمل ببنيته القديمة. شغّل hermes desktop --force-build في الطرفية لإعادة بنائه، وتجد خطأ البناء في سجل التحديث.'
    }
  },
  {
    english:
      /the Desktop app rebuild failed - you are running the previous app build\. Run hermes desktop --force-build from a terminal to retry\./y,
    text: {
      zh: () => '桌面应用重新构建失败，你正在运行之前的应用构建，请在终端运行 hermes desktop --force-build 重试',
      'zh-hant': () =>
        '桌面應用程式重新建置失敗，你正在執行先前的應用程式建置。請在終端機執行 hermes desktop --force-build 重試。',
      ja: () =>
        'デスクトップアプリの再ビルドに失敗したため、以前のアプリのビルドで動作しています。ターミナルで hermes desktop --force-build を実行して再試行してください。',
      ru: () =>
        'пересборка приложения не удалась — у вас работает прежняя сборка. Выполните hermes desktop --force-build в терминале, чтобы повторить.',
      ar: () =>
        'فشلت إعادة بناء تطبيق سطح المكتب، وأنت تستخدم البنية السابقة للتطبيق. شغّل hermes desktop --force-build من الطرفية لإعادة المحاولة.'
    }
  },
  {
    english:
      /the Desktop app rebuild failed, so you may still be running the previous build\. Run '?hermes desktop --force-build'? in a terminal to retry\./y,
    text: {
      zh: () => '桌面应用重新构建失败，你可能仍在运行之前的构建，请在终端运行 hermes desktop --force-build 重试',
      'zh-hant': () =>
        '桌面應用程式重新建置失敗，你可能仍在執行先前的建置。請在終端機執行 hermes desktop --force-build 重試。',
      ja: () =>
        'デスクトップアプリの再ビルドに失敗したため、以前のビルドのまま動作している可能性があります。ターミナルで hermes desktop --force-build を実行して再試行してください。',
      ru: () =>
        'пересборка приложения не удалась, поэтому, возможно, у вас всё ещё работает прежняя сборка. Выполните hermes desktop --force-build в терминале, чтобы повторить.',
      ar: () =>
        'فشلت إعادة بناء تطبيق سطح المكتب، لذا قد تكون لا تزال تستخدم البنية السابقة. شغّل hermes desktop --force-build في الطرفية لإعادة المحاولة.'
    }
  },
  {
    english:
      /one step is left for you: your local source changes may still be parked in git stash\. Run '?hermes update'? in a terminal for the exact commands\./y,
    text: {
      zh: () =>
        '还有一步需要你处理：你的本地源码改动可能仍暂存在 git stash 中，请在终端运行 hermes update 查看具体命令',
      'zh-hant': () =>
        '還有一個步驟需要你處理：你的本機原始碼變更可能仍暫存在 git stash 中。請在終端機執行 hermes update 查看確切的指令。',
      ja: () =>
        'あと 1 つ、あなたが行う手順が残っています。ローカルのソース変更がまだ git stash に退避されている可能性があります。正確なコマンドはターミナルで hermes update を実行して確認してください。',
      ru: () =>
        'остался один шаг для вас: ваши локальные изменения исходного кода могут всё ещё лежать в git stash. Выполните hermes update в терминале, чтобы увидеть точные команды.',
      ar: () =>
        'بقيت خطوة واحدة عليك: قد تكون تغييراتك المحلية على الشيفرة المصدرية لا تزال محفوظة في git stash. شغّل hermes update في الطرفية لمعرفة الأوامر الدقيقة.'
    }
  },
  {
    english: /its post-update steps were interrupted\. The next launch or '?hermes update'? finishes them\./y,
    text: {
      zh: () => '更新后的收尾步骤被中断，下次启动或运行 hermes update 时会完成',
      'zh-hant': () => '更新後的收尾步驟遭到中斷。下次啟動或執行 hermes update 時會完成這些步驟。',
      ja: () => '更新後の手順が中断されました。次回の起動時または hermes update で完了します。',
      ru: () => 'шаги после обновления были прерваны. Следующий запуск или hermes update завершит их.',
      ar: () => 'تمت مقاطعة خطوات ما بعد التحديث. سيُكملها التشغيل التالي أو الأمر hermes update.'
    }
  },
  {
    english:
      /its post-update steps \(gateway resume\) were interrupted\. Run '?hermes update'? again to finish them\./y,
    text: {
      zh: () => '更新后的收尾步骤（网关恢复）被中断，请再次运行 hermes update 完成这些步骤',
      'zh-hant': () => '更新後的收尾步驟（閘道恢復）遭到中斷。請再次執行 hermes update 完成這些步驟。',
      ja: () =>
        '更新後の手順（ゲートウェイの再開）が中断されました。もう一度 hermes update を実行して完了してください。',
      ru: () =>
        'шаги после обновления (возобновление шлюза) были прерваны. Выполните hermes update ещё раз, чтобы завершить их.',
      ar: () => 'تمت مقاطعة خطوات ما بعد التحديث (استئناف البوابة). شغّل hermes update مرة أخرى لإنهائها.'
    }
  },
  {
    english:
      /'?hermes update'? exited with code (-?\d+) afterwards\. Run '?hermes update'? in a terminal to finish any remaining steps\./y,
    text: {
      zh: code => `hermes update 随后以代码 ${code} 退出，请在终端运行 hermes update 完成剩余步骤`,
      'zh-hant': code => `hermes update 隨後以代碼 ${code} 結束。請在終端機執行 hermes update 完成其餘步驟。`,
      ja: code =>
        `その後 hermes update がコード ${code} で終了しました。ターミナルで hermes update を実行して残りの手順を完了してください。`,
      ru: code =>
        `затем hermes update завершился с кодом ${code}. Выполните hermes update в терминале, чтобы завершить оставшиеся шаги.`,
      ar: code => `ثم انتهى hermes update بالرمز ${code}. شغّل hermes update في الطرفية لإنهاء أي خطوات متبقية.`
    }
  },
  {
    english:
      /the update hand-off was interrupted by (\w+) before its remaining steps finished\. The next launch or hermes update finishes them\./y,
    text: {
      zh: signal => `更新交接在剩余步骤完成前被 ${signal} 中断，下次启动或运行 hermes update 时会完成这些步骤`,
      'zh-hant': signal => `更新交接在其餘步驟完成前被 ${signal} 中斷。下次啟動或執行 hermes update 時會完成這些步驟。`,
      ja: signal =>
        `更新の引き継ぎが、残りの手順の完了前に ${signal} で中断されました。次回の起動時または hermes update で完了します。`,
      ru: signal =>
        `передача обновления была прервана сигналом ${signal} до завершения оставшихся шагов. Следующий запуск или hermes update завершит их.`,
      ar: signal =>
        `تمت مقاطعة تسليم التحديث بالإشارة ${signal} قبل اكتمال خطواته المتبقية. سيُكملها التشغيل التالي أو الأمر hermes update.`
    }
  },
  {
    english: /the new app could not be staged; the previous app was kept\. Run the update again\./y,
    text: {
      zh: () => '新应用无法暂存，已保留之前的应用，请重新运行更新',
      'zh-hant': () => '無法暫存新的應用程式，已保留先前的應用程式。請再次執行更新。',
      ja: () =>
        '新しいアプリをステージングできなかったため、以前のアプリを残しました。更新をもう一度実行してください。',
      ru: () => 'новое приложение не удалось подготовить; прежнее приложение сохранено. Запустите обновление ещё раз.',
      ar: () => 'تعذر تجهيز التطبيق الجديد، فأُبقي على التطبيق السابق. شغّل التحديث مرة أخرى.'
    }
  },
  {
    english: /the new app could not replace the old one; the previous app was kept\. Run the update again\./y,
    text: {
      zh: () => '新应用无法替换旧应用，已保留之前的应用，请重新运行更新',
      'zh-hant': () => '新的應用程式無法取代舊的應用程式，已保留先前的應用程式。請再次執行更新。',
      ja: () =>
        '新しいアプリで古いアプリを置き換えられなかったため、以前のアプリを残しました。更新をもう一度実行してください。',
      ru: () =>
        'новое приложение не смогло заменить старое; прежнее приложение сохранено. Запустите обновление ещё раз.',
      ar: () => 'تعذر أن يحل التطبيق الجديد محل القديم، فأُبقي على التطبيق السابق. شغّل التحديث مرة أخرى.'
    }
  },
  {
    english: /the new app could not be installed; the previous app was restored\. Run the update again\./y,
    text: {
      zh: () => '新应用无法安装，已恢复之前的应用，请重新运行更新',
      'zh-hant': () => '無法安裝新的應用程式，已還原先前的應用程式。請再次執行更新。',
      ja: () =>
        '新しいアプリをインストールできなかったため、以前のアプリを復元しました。更新をもう一度実行してください。',
      ru: () =>
        'новое приложение не удалось установить; прежнее приложение восстановлено. Запустите обновление ещё раз.',
      ar: () => 'تعذر تثبيت التطبيق الجديد، فاستُعيد التطبيق السابق. شغّل التحديث مرة أخرى.'
    }
  },
  {
    english:
      /installing the new app failed and the previous app could not be restored\. Reinstall Hermes \(the rebuilt app is at (.+?)\)\.(?= |$)/y,
    text: {
      zh: rebuilt => `新应用安装失败，且之前的应用无法恢复，请重新安装 Hermes（重新构建的应用位于 ${rebuilt}）`,
      'zh-hant': rebuilt =>
        `新的應用程式安裝失敗，且無法還原先前的應用程式。請重新安裝 Hermes（重新建置的應用程式位於 ${rebuilt}）。`,
      ja: rebuilt =>
        `新しいアプリのインストールに失敗し、以前のアプリも復元できませんでした。Hermes を再インストールしてください（再ビルドしたアプリは ${rebuilt} にあります）。`,
      ru: rebuilt =>
        `установка нового приложения не удалась, и прежнее приложение не удалось восстановить. Переустановите Hermes (пересобранное приложение находится в ${rebuilt}).`,
      ar: rebuilt =>
        `فشل تثبيت التطبيق الجديد وتعذرت استعادة التطبيق السابق. أعد تثبيت Hermes (التطبيق المُعاد بناؤه موجود في ${rebuilt}).`
    }
  },
  {
    english: /Hermes also could not reopen itself - open it manually\./y,
    text: {
      zh: () => 'Hermes 也无法自行重新打开，请手动打开',
      'zh-hant': () => 'Hermes 也無法自行重新開啟，請手動開啟。',
      ja: () => 'Hermes を自動で開き直すこともできませんでした。手動で開いてください。',
      ru: () => 'Hermes также не смог открыться сам — откройте его вручную.',
      ar: () => 'كما تعذر على Hermes إعادة فتح نفسه، فافتحه يدويًا.'
    }
  },
  {
    english:
      /Update complete, but the rebuilt app can't relaunch itself \(its sandbox helper needs root ownership\)\. Reopen Hermes to finish\./y,
    text: {
      zh: () =>
        '更新完成，但重新构建的应用无法自行重新启动（它的沙盒辅助程序需要 root 所有权），请重新打开 Hermes 以完成更新',
      'zh-hant': () =>
        '更新完成，但重新建置的應用程式無法自行重新啟動（其沙箱輔助程式需要 root 擁有權）。請重新開啟 Hermes 以完成更新。',
      ja: () =>
        '更新は完了しましたが、再ビルドしたアプリは自分で再起動できません（サンドボックスヘルパーに root の所有権が必要です）。Hermes を開き直して完了してください。',
      ru: () =>
        'Обновление завершено, но пересобранное приложение не может перезапуститься само (его вспомогательной программе песочницы нужен владелец root). Откройте Hermes снова, чтобы завершить.',
      ar: () =>
        'اكتمل التحديث، لكن التطبيق المُعاد بناؤه لا يستطيع إعادة تشغيل نفسه (يحتاج مساعد العزل الخاص به إلى ملكية root). أعد فتح Hermes للإنهاء.'
    }
  },
  {
    english:
      /Backend updated, but the desktop app package \(AppImage\/deb\/rpm\) was not changed\. Update or reinstall it to match\./y,
    text: {
      zh: () => '后端已更新，但桌面应用包（AppImage/deb/rpm）未更改，请更新或重新安装它以保持一致',
      'zh-hant': () => '後端已更新，但桌面應用程式套件（AppImage/deb/rpm）未變更。請更新或重新安裝它以保持一致。',
      ja: () =>
        'バックエンドは更新されましたが、デスクトップアプリのパッケージ（AppImage/deb/rpm）は変更されていません。一致させるために更新または再インストールしてください。',
      ru: () =>
        'Бэкенд обновлён, но пакет приложения (AppImage/deb/rpm) не изменился. Обновите или переустановите его, чтобы версии совпали.',
      ar: () =>
        'تم تحديث الواجهة الخلفية، لكن حزمة تطبيق سطح المكتب (AppImage/deb/rpm) لم تتغير. حدّثها أو أعد تثبيتها لمطابقتها.'
    }
  },
  {
    english: /Update complete\. Reopen Hermes to finish \(it could not restart itself\)\./y,
    text: {
      zh: () => '更新完成，请重新打开 Hermes 以完成更新（它无法自行重启）',
      'zh-hant': () => '更新完成。請重新開啟 Hermes 以完成更新（它無法自行重新啟動）。',
      ja: () => '更新が完了しました。Hermes を開き直して完了してください（自動で再起動できませんでした）。',
      ru: () => 'Обновление завершено. Откройте Hermes снова, чтобы завершить (он не смог перезапуститься сам).',
      ar: () => 'اكتمل التحديث. أعد فتح Hermes للإنهاء (تعذر عليه إعادة تشغيل نفسه).'
    }
  },
  {
    english:
      /the Desktop app could not be replaced because (.+?) is using its folder\. It is not part of Hermes, so it was left running\. Close it and update again, or choose to close it below\./y,
    text: {
      zh: names =>
        `桌面应用无法替换，因为 ${names} 正在使用它的文件夹，该程序不属于 Hermes，因此未被关闭，请关闭它后重新更新，或在下方选择关闭它`,
      'zh-hant': names =>
        `桌面應用程式無法取代，因為 ${names} 正在使用其資料夾。它不屬於 Hermes，因此未被關閉。請關閉它後再次更新，或在下方選擇關閉它。`,
      ja: names =>
        `${names} がフォルダーを使用しているため、デスクトップアプリを置き換えられませんでした。Hermes の一部ではないため、実行したままにしています。閉じてからもう一度更新するか、下で閉じることを選んでください。`,
      ru: names =>
        `приложение не удалось заменить, потому что его папку использует ${names}. Эта программа не входит в Hermes, поэтому её оставили запущенной. Закройте её и обновите снова или выберите закрытие ниже.`,
      ar: names =>
        `تعذر استبدال تطبيق سطح المكتب لأن ${names} يستخدم مجلده. هذا البرنامج ليس جزءًا من Hermes، لذا تُرك قيد التشغيل. أغلقه وحدّث مرة أخرى، أو اختر إغلاقه أدناه.`
    }
  },
  {
    english:
      /the Desktop app could not be replaced because (.+?) is using its folder\. It is not part of Hermes, so it was left running\. Close it yourself \(Task Manager\) and update again\./y,
    text: {
      zh: names =>
        `桌面应用无法替换，因为 ${names} 正在使用它的文件夹，该程序不属于 Hermes，因此未被关闭，请自行关闭它（任务管理器）后重新更新`,
      'zh-hant': names =>
        `桌面應用程式無法取代，因為 ${names} 正在使用其資料夾。它不屬於 Hermes，因此未被關閉。請自行關閉它（工作管理員）後再次更新。`,
      ja: names =>
        `${names} がフォルダーを使用しているため、デスクトップアプリを置き換えられませんでした。Hermes の一部ではないため、実行したままにしています。自分で閉じてから（タスク マネージャー）、もう一度更新してください。`,
      ru: names =>
        `приложение не удалось заменить, потому что его папку использует ${names}. Эта программа не входит в Hermes, поэтому её оставили запущенной. Закройте её сами (Диспетчер задач) и обновите снова.`,
      ar: names =>
        `تعذر استبدال تطبيق سطح المكتب لأن ${names} يستخدم مجلده. هذا البرنامج ليس جزءًا من Hermes، لذا تُرك قيد التشغيل. أغلقه بنفسك (مدير المهام) ثم حدّث مرة أخرى.`
    }
  },
  {
    english:
      /the new Desktop build could not be verified\. Nothing was removed\. If Hermes does not start normally, run '?hermes desktop --force-build'? in a terminal to rebuild it\./y,
    text: {
      zh: () =>
        '无法验证新的桌面构建，没有删除任何内容，如果 Hermes 无法正常启动，请在终端运行 hermes desktop --force-build 重新构建',
      'zh-hant': () =>
        '無法驗證新的桌面建置，未移除任何內容。若 Hermes 無法正常啟動，請在終端機執行 hermes desktop --force-build 重新建置。',
      ja: () =>
        '新しいデスクトップビルドを検証できませんでした。何も削除されていません。Hermes が正常に起動しない場合は、ターミナルで hermes desktop --force-build を実行して再ビルドしてください。',
      ru: () =>
        'новую сборку приложения не удалось проверить. Ничего не удалено. Если Hermes не запускается нормально, выполните hermes desktop --force-build в терминале, чтобы пересобрать его.',
      ar: () =>
        'تعذر التحقق من بنية سطح المكتب الجديدة. لم يُحذف شيء. إذا لم يبدأ Hermes بشكل طبيعي، فشغّل hermes desktop --force-build في الطرفية لإعادة بنائه.'
    }
  },
  {
    english: /it could not restart every messaging gateway\. Run [`']?hermes gateway start --all[`']? in a terminal\./y,
    text: {
      zh: () => '无法重启所有消息网关，请在终端运行 hermes gateway start --all',
      'zh-hant': () => '無法重新啟動所有訊息閘道。請在終端機執行 hermes gateway start --all。',
      ja: () =>
        'すべてのメッセージングゲートウェイを再起動できませんでした。ターミナルで hermes gateway start --all を実行してください。',
      ru: () => 'не удалось перезапустить все шлюзы сообщений. Выполните hermes gateway start --all в терминале.',
      ar: () => 'تعذرت إعادة تشغيل جميع بوابات المراسلة. شغّل hermes gateway start --all في الطرفية.'
    }
  },
  {
    english: /a post-update step failed unexpectedly\. Run '?hermes update'? again to finish it\./y,
    text: {
      zh: () => '更新后的某个步骤意外失败，请再次运行 hermes update 完成它',
      'zh-hant': () => '更新後的某個步驟意外失敗。請再次執行 hermes update 完成它。',
      ja: () => '更新後の手順の 1 つが予期せず失敗しました。もう一度 hermes update を実行して完了してください。',
      ru: () =>
        'один из шагов после обновления неожиданно завершился ошибкой. Выполните hermes update ещё раз, чтобы завершить его.',
      ar: () => 'فشلت إحدى خطوات ما بعد التحديث بشكل غير متوقع. شغّل hermes update مرة أخرى لإنهائها.'
    }
  },
  {
    english:
      /a follow-up step's processes could not be stopped, so Hermes was not reopened\. Reopen Hermes once they finish, or restart Windows first\./y,
    text: {
      zh: () => '某个后续步骤的进程无法停止，因此 Hermes 没有重新打开，请在它们结束后重新打开 Hermes，或先重启 Windows',
      'zh-hant': () =>
        '某個後續步驟的處理程序無法停止，因此 Hermes 沒有重新開啟。請在它們結束後重新開啟 Hermes，或先重新啟動 Windows。',
      ja: () =>
        '後続手順のプロセスを停止できなかったため、Hermes を開き直しませんでした。プロセスが終了してから Hermes を開き直すか、先に Windows を再起動してください。',
      ru: () =>
        'процессы одного из последующих шагов не удалось остановить, поэтому Hermes не был открыт снова. Откройте Hermes, когда они завершатся, или сначала перезапустите Windows.',
      ar: () =>
        'تعذر إيقاف عمليات إحدى خطوات المتابعة، لذا لم يُعَد فتح Hermes. أعد فتح Hermes بعد انتهائها، أو أعد تشغيل Windows أولًا.'
    }
  }
]

function matchPhrase(message: string, at: number): { phrase: UpdaterPhrase; captures: string[]; end: number } | null {
  for (const phrase of UPDATER_PHRASES) {
    phrase.english.lastIndex = at
    const match = phrase.english.exec(message)

    if (match) {
      return { phrase, captures: match.slice(1), end: phrase.english.lastIndex }
    }
  }

  return null
}

/** The updater's English result message in the renderer's language; whole English when any phrase is unknown. */
export function localizeUpdaterMessage(message: string, id: unknown): string {
  const locale = resolveMainCopyLocale(id)

  if (locale === 'en') {
    return message
  }

  let translated = ''
  let afterLead = true
  let at = 0

  while (at < message.length) {
    if (message[at] === ' ') {
      at += 1
      continue
    }

    const found = matchPhrase(message, at)

    if (found === null) {
      return message
    }

    translated += (afterLead ? '' : PHRASE_JOINER[locale]) + found.phrase.text[locale](...found.captures)
    afterLead = found.phrase.lead === true
    at = found.end
  }

  // A lead with no clause after it says nothing on its own.
  return translated === '' || afterLead ? message : translated
}
