import type { TranslationOverrides } from './define-locale'
import { ruDesktopCommands } from './ru_desktop_commands'
import { ruSessionCommands } from './ru_session_commands'

// Shell notices (remote-display toast, butterbar, keep-awake offer), spread into ru.ts.
export const ruNotices = {
  remoteDisplayBanner: {
    message: reason =>
      `Включён программный рендеринг — обнаружен удалённый дисплей (${reason}). GPU-ускорение отключено, чтобы избежать мерцания.`
  },
  butterbar: {
    goTo: (index, total) => `Показать уведомление ${index} из ${total}`,
    legal: {
      before: 'Использование Hermes Agent регулируется нашими ',
      terms: 'Условиями обслуживания',
      between: ' и ',
      privacy: 'Политикой конфиденциальности',
      after: '.'
    }
  },
  promptNotices: {
    legacySendUnconfirmed:
      'Этот сервер не смог подтвердить предыдущую отправку этого сообщения, поэтому оно, возможно, уже обработано. Проверьте разговор, прежде чем отправлять его снова.',
    restoredDraftAttachmentsDropped:
      'Вложения из неотправленного сообщения не восстановлены. Прикрепите их снова, прежде чем отправлять его.',
    mcpReloadDeferred:
      'Чат занят: изменение MCP применится, когда завершится текущий ход и MCP будет перезагружен снова, или при повторном открытии чата',
    mcpReloadUnavailable: servers => `Не удалось подключиться: ${servers}`,
    compactedTurnUnavailable:
      'При сжатии чата это сообщение было заменено кратким содержанием, поэтому его больше нельзя восстановить или изменить.',
    staleTurnUnavailable: 'Этого сообщения больше нет в истории этого чата.',
    sessionCommands: ruSessionCommands,
    desktopCommands: ruDesktopCommands
  },
  keepAwakeOffer: {
    title: 'Компьютер ушёл в сон, пока Hermes работал',
    message:
      'Hermes может не давать компьютеру засыпать, пока выполняется задача. Экран по-прежнему будет выключаться, а при работе от батареи компьютер всё же может уйти в сон.',
    action: 'Не давать засыпать во время работы'
  },
  freePlanLimit: {
    title: 'Вы исчерпали бесплатный лимит',
    body: time =>
      (time ? `Ваш бесплатный лимит обновится в ${time}. ` : '') +
      'Тарифы от 20 долларов США в месяц включают квоту для любых моделей и доступ к Hermes в облаке. Hermes продолжит работу, даже если вы выключите компьютер.',
    status: time => (time ? `Бесплатный лимит исчерпан · Обновится в ${time}` : 'Бесплатный лимит исчерпан'),
    viewPlans: 'Посмотреть тарифы',
    sendWhenResets: 'Отправить после обновления лимита',
    sendsAt: time => `Отправка в ${time}`,
    welcomeBack: 'С возвращением! Отправить ваше предыдущее сообщение?',
    sendPrompt: 'Отправить предыдущее сообщение'
  },
  billingBlock: {
    titleNous: 'Кредиты Nous закончились',
    titleProvider: provider => `Кредиты закончились — ${provider}`,
    fallbackMessage: 'В вашем аккаунте закончились кредиты. Пополните баланс, чтобы продолжить.',
    customProvider: 'Пользовательский эндпоинт',
    selectedModel: 'выбранной модели',
    providerExhausted: (provider, model) =>
      `${provider} сообщает, что для ${model} исчерпаны средства, кредиты или права аккаунта.`,
    subscriptionExhausted: (provider, model) =>
      `${provider} сообщает, что лимит подписки Claude для ${model} исчерпан (включённая квота и кредиты дополнительного использования).`,
    subscriptionMaybeExhausted: (provider, model) =>
      `${provider} сообщает, что лимит подписки Claude для ${model}, возможно, исчерпан (включённая квота и кредиты дополнительного использования), но сама эта ошибка не доказывает проблему с оплатой.`,
    openBilling: 'Открыть биллинг',
    addCredits: 'Пополнить кредиты',
    dismiss: 'Скрыть'
  }
} satisfies Pick<
  TranslationOverrides,
  'remoteDisplayBanner' | 'butterbar' | 'promptNotices' | 'keepAwakeOffer' | 'billingBlock' | 'freePlanLimit'
>
