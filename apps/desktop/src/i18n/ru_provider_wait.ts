import type { ProviderWaitThreadCopy } from './types_provider_wait'

// Backend wait / retry status lines (see types_provider_wait.ts), spread into
// `assistant.thread` in ru.ts.
export const ruProviderWait: ProviderWaitThreadCopy = {
  failedTurnNotice: 'Запрос не был обработан. Отправьте его снова, если всё ещё хотите, чтобы я его выполнил.',
  failedTurnRestartNotice:
    'Шлюз перезапускается: этот ход был прерван и не будет запущен снова. Отправьте сообщение снова, когда Hermes переподключится.',
  failedTurnShutdownNotice:
    'Шлюз завершает работу: этот ход был прерван и не будет запущен снова. Отправьте сообщение снова, когда Hermes вернётся.',
  emptyResponseNotice:
    'Модель в этот раз не дала ответа даже после повторных попыток. Отправьте `continue`, чтобы попробовать ещё раз, или смените модель через /model.',
  failedTurnAutomationNotice:
    'Автоматическая доставка была прервана и не была запущена снова. Некоторые действия могли уже выполниться; проверьте их результаты.',
  failedTurnPartialNotice:
    'Этот ход не завершился. Некоторые действия могли уже выполниться; проверьте их результат, прежде чем отправлять снова.',
  modelContinuing: (attempt, maxAttempts) =>
    `Модель вернула рассуждения без итогового ответа — запрашиваем продолжение (${attempt}/${maxAttempts})`,
  providerReconnecting: (elapsedSeconds, kind) =>
    `От провайдера нет ${kind === 'output' ? 'вывода' : 'ответа'} уже ${elapsedSeconds} с — переподключение…`,
  providerRetrying: (retrySeconds, attempt, maxAttempts) =>
    `Ожидание провайдера — повтор через ${retrySeconds} с (попытка ${attempt}/${maxAttempts})`,
  providerRetryReasons: {
    rate_limited: 'Превышен лимит запросов',
    overloaded: 'Провайдер перегружен',
    free_model_busy: 'Бесплатная модель занята'
  },
  providerRetryingAfter: (reason, resetWindow, retrySeconds, attempt, maxAttempts) =>
    `${reason} — ${resetWindow ? `сброс через ${resetWindow}, ` : ''}повтор через ${retrySeconds} с (попытка ${attempt}/${maxAttempts})`,
  providerAutoRecovering: (retrySeconds, cycle, total, stopHint) =>
    `Провайдер временно недоступен — автоматический повтор через ${retrySeconds} с (цикл ${cycle}/${total})${
      stopHint ? `; ${stopHint}` : ''
    }`,
  providerStopHints: {
    esc: 'нажмите Esc, чтобы остановить',
    cancelRequest: 'отмените запрос, чтобы остановить',
    stopCommand: 'отправьте /stop, чтобы отменить'
  },
  providerWaitPhases: {
    first_event: seconds => `${seconds} с ожидания первого события провайдера`,
    reconnect: seconds => `${seconds} с ожидания первого события провайдера после переподключения`,
    pre_progress: seconds => `поток провайдера открыт; ${seconds} с без существенного прогресса модели`,
    post_event: seconds => `поток провайдера активен; ${seconds} с без событий потока`,
    first_chunk: seconds => `${seconds} с ожидания первого фрагмента потока`,
    post_chunk: seconds => `поток открыт; ${seconds} с без вывода потока`
  },
  providerWaitNotice: (model, phaseText, watchdog, stillWaiting) =>
    `${stillWaiting ? 'Всё ещё ожидаем' : 'Ожидаем'} ${model} — ${phaseText}${
      watchdog ? ` (автопереподключение: сторожевой таймер «${watchdog.label}» через ${watchdog.seconds} с)` : ''
    }`
}
