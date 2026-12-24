import type { TranslationOverrides } from './define-locale'

export const ruRuntime = {
  timelineEvents: {
    modelChanged: 'модель изменена',
    resumedInterruptedTurn: 'прерванный ход возобновлён',
    personalityChanged: 'личность изменена',
    backgroundAgentWorkFinished: 'работа фонового агента завершена',
    backgroundAgentsFinished: (count: number) => `завершено фоновых агентов: ${count}`,
    backgroundProcessFinished: 'фоновый процесс завершён',
    backgroundProcessTitle: (outcome, command, exitCode) =>
      `Фоновый процесс ${{ finished: 'завершён', failed: 'завершился с ошибкой', terminated: 'остановлен', lost: 'потерян' }[outcome]}${exitCode ? ` (код выхода ${exitCode})` : ''}${command ? `: ${command}` : ''}`,
    backgroundProcessesFinished: (count: number) => `Завершено фоновых процессов: ${count}`,
    backgroundProcessResults: (count: number) => `Результаты фоновых процессов: ${count}`
  },
  runtimeErrors: {
    previewTargetUnavailable: (target: string) => `Не удалось открыть цель предпросмотра: ${target}`,
    desktopBridgeUnavailable: 'Мост приложения недоступен',
    artifactWriteFailed: 'Не удалось записать файл артефакта',
    previewBrowserBridgeUnavailable: 'Мост приложения для браузера предпросмотра недоступен',
    remotePreviewLoadFailed: 'Не удалось загрузить удалённый HTML-предпросмотр',
    previewBufferBridgeUnavailable: 'Мост приложения для буфера предпросмотра недоступен',
    remotePreviewStageFailed: 'Не удалось подготовить удалённый HTML-предпросмотр',
    hermesDesktopBridgeUnavailable: 'Мост Hermes Desktop недоступен',
    savingUnavailable: 'Сохранение недоступно',
    renameUnavailable: 'Переименование недоступно',
    deleteUnavailable: 'Удаление недоступно',
    gatewayFilePathMissing: 'Отсутствует путь к файлу на шлюзе',
    fileDownloadBridgeUnavailable: 'Мост приложения для скачивания файлов недоступен',
    attachmentReadFailed: (label: string) => `Не удалось прочитать ${label}`,
    noActiveSessionToRestore: 'Нет активного сеанса для восстановления.',
    restoreMessageNotFound: 'Не удалось найти сообщение для восстановления.',
    restoreEmptyMessage: 'Нельзя восстановить пустое сообщение.',
    restoreUnavailableForMessage: 'Восстановление недоступно для этого сообщения.',
    newSessionMissingId: 'Новый сеанс не вернул сохранённый идентификатор.',
    quickEntryDestinationChanged: (drift: string) =>
      `Целевой сеанс быстрого ввода изменился во время создания: ${drift}`,
    noActiveSessionForRestart: 'Нет активного сеанса для фонового перезапуска',
    backgroundRestartNoTaskId: 'Фоновый перезапуск не вернул идентификатор задачи',
    gatewayNotConnected: 'Шлюз Hermes не подключён',
    gatewayUnavailable: 'Шлюз Hermes недоступен',
    gatewayNotConnectedShort: 'Шлюз не подключён',
    gatewayDisconnected: 'Шлюз отключён',
    backendReconnecting: (profile: string) =>
      `Бэкенд профиля «${profile}» переподключается. Повторите попытку, когда подключение восстановится.`,
    gatewayRestarting: 'Hermes перезапускается или ещё запускается. Повторите попытку через несколько секунд.',
    gatewayUnavailableForProfile: (profile: string) => `Шлюз Hermes недоступен для профиля «${profile}»`,
    registryDialUnsupported: 'Эта сборка приложения не поддерживает подключения из реестра. Обновите Hermes Desktop.',
    sessionControlGatewayUnavailable: 'Шлюз управления сеансом недоступен',
    profileChangedWhileConnecting: 'Активный профиль Hermes изменился во время подключения',
    connectionNotActive: (label: string) => `Соединение «${label}» не стало активным.`,
    connectionTimedOut: (label: string) => `Истекло время ожидания подключения к «${label}».`,
    profileConnectTimedOut: (profile: string) => `Истекло время ожидания подключения к профилю «${profile}»`,
    profileWsUrlTimedOut: (profile: string) =>
      `Истекло время ожидания повторного получения WebSocket URL шлюза для профиля «${profile}»`,
    gatewayWsUrlTimedOut: 'Истекло время ожидания получения WebSocket URL шлюза',
    gatewayWsUrlRemintTimedOut: 'Истекло время ожидания повторного получения WebSocket URL шлюза',
    unexpectedGatewayWsPath: (path: string) => `Неожиданный путь WebSocket шлюза: ${path}`,
    defaultProfileUnsupported: 'Эта версия приложения не умеет сохранять профиль по умолчанию.',
    clipboardUnavailable: 'API буфера обмена недоступен',
    pluginFolderUnavailable:
      'Папка плагинов приложения недоступна. Повторите попытку, прежде чем запускать первую сборку.',
    manifestMinContextInvalid: 'Минимальное контекстное окно должно быть числом или пустым значением',
    manifestToolsNotList: 'Поле tools должно быть списком',
    manifestToolAutoInstall: (index: number) => `Инструмент ${index} не может запрашивать автоматическую установку`,
    manifestPluginsNotList: 'Поле plugins должно быть списком',
    manifestSchemaUnsupported: 'Поддерживается только версия 1 схемы манифеста',
    mcpDocNotObject: 'Ожидался объект JSON',
    mcpDocNeedsName: 'Оберните сервер в {"mcpServers": {"name": …}}, чтобы у него было имя',
    transcriptionInvalid: 'Недопустимый ответ транскрибации.',
    transcriptionProviderError: 'Провайдер транскрибации вернул ответ с ошибкой.',
    speechSynthesisTimedOut: (seconds: number, provider: string) =>
      `Синтез речи не завершился за ${seconds} с (${provider} не ответил).`,
    transcriptionTimedOut: (seconds: number, provider: string) =>
      `Расшифровка речи не завершилась за ${seconds} с (нет ответа от ${provider})`,
    sttHttpError: (provider: string, status: number, detail: string) =>
      `Ошибка ${provider} STT (HTTP ${status}): ${detail}`,
    ttsHttpError: (provider: string, status: number, detail: string) =>
      `Ошибка ${provider} TTS (HTTP ${status}): ${detail}`,
    pluginIdentifierRequired: 'Требуется идентификатор плагина.',
    pluginIdentifierInvalid: 'Недопустимый идентификатор плагина.',
    mcpOauthCallbackUnsupported: 'Обновите Hermes Desktop для поддержки обратных вызовов MCP OAuth.',
    mcpOauthTimedOut: 'Истекло время ожидания авторизации MCP OAuth',
    mcpOauthBrowserUnsupported:
      'Вход в MCP из браузера на другом устройстве пока не поддерживается. Откройте Hermes на компьютере, где он запущен, или используйте настольное приложение.',
    agentConfigLoading: 'Конфигурация агента ещё загружается.',
    agentAppearanceSaveFailed: 'Не удалось сохранить внешний вид агента.',
    agentTransferRemoteConfig:
      'Этот облачный агент хранит настройки в удалённой конфигурации, поэтому не может принять перенос.',
    projectMoveConnectionChanged: 'Активное подключение Hermes изменилось во время перемещения',
    projectMoveMembershipFailed: detail =>
      `Папка чата перемещена, но не удалось обновить принадлежность к проекту: ${detail}`,
    cloudMachineAsleep: name => `Компьютер Hermes Cloud «${name}» спит; откройте его, чтобы разбудить.`,
    connectionRemovalUnavailable: 'Удаление подключения недоступно.',
    usageUnavailable: 'Данные об использовании недоступны.',
    invalidFileName: 'Недопустимое имя',
    renameConnectionChanged: 'Подключение рабочей области изменилось во время переименования',
    renameUnsupported: 'Этот шлюз не поддерживает переименование',
    replayOwnerUnavailable: 'Владелец воспроизведения недоступен; откройте сеанс заново',
    sessionOwnerAmbiguous:
      'Этот ID сеанса принадлежит нескольким профилям; выберите профиль-владелец, прежде чем продолжить',
    gatewayConnectionChangedReopen: 'Подключение к шлюзу Hermes изменилось; откройте сеанс заново',
    avatarImageTooLarge: 'Изображение слишком большое (максимум 15 МБ).',
    avatarImageTypeUnsupported: 'Неподдерживаемый тип изображения. Используйте PNG, JPEG, WebP или GIF.',
    avatarPhotoReadFailed: 'Не удалось прочитать фото.',
    avatarPhotoDimensionsFailed: 'Не удалось определить размеры фото.',
    audioContextUnavailable: 'AudioContext недоступен для прослушивания слова активации на клиенте',
    connectionBridgeUnavailable: 'Мост соединений Hermes Desktop недоступен',
    builtinProviderId: (id: string, suggestion: string) =>
      `«${id}» — идентификатор встроенного провайдера. Укажите для этого эндпоинта другой идентификатор (например, «${suggestion}»).`,
    sharedProviderEndpoint: (id: string) =>
      `«${id}» — общий эндпоинт из профиля по умолчанию. Измените его там или сначала отключите совместное использование провайдеров в этом профиле.`,
    sharedEndpointPinned: (id: string, profiles: string) =>
      `«${id}» — провайдер модели для профилей с общими провайдерами: ${profiles}. Перед удалением переключите их на другой провайдер (или отключите там совместное использование провайдеров).`,
    sharedProviderAccount: (id: string) =>
      `Вход в «${id}» выполнен в профиле по умолчанию. Выйдите там или сначала войдите в этом профиле.`,
    backendConnectTimedOut: (seconds: null | number) =>
      seconds === null
        ? 'Не удалось дождаться ответа фоновой службы Hermes.'
        : `Не удалось дождаться ответа фоновой службы Hermes за ${seconds} с.`,
    desktopQuitting: 'Hermes Desktop завершает работу.',
    sshBootstrapCancelledByQuit: 'Установка SSH-подключения отменена: Hermes Desktop завершает работу.',
    imageCopyNoDimensions: 'У изображения нет размеров, его нельзя скопировать',
    imageCopyCanvasUnavailable: 'Контекст Canvas 2D недоступен',
    imageCopyEncodeFailed: 'Не удалось закодировать изображение в PNG',
    imageCopyDecodeFailed: 'Не удалось декодировать изображение для копирования в буфер обмена',
    imageCopyFetchFailed: (status: number) => `Не удалось загрузить изображение (${status})`,
    imageCopyNeedsSecureContext: 'Для копирования изображений в буфер обмена нужен защищённый контекст (HTTPS)',
    transferActionFailed: name => `Не удалось выполнить ${name}.`,
    transferBackupNoPath: 'Резервная копия не сообщила, куда она записана.',
    transferBackupChanged: 'Резервная копия изменилась во время чтения. Попробуйте ещё раз.',
    transferRetryMayRestore:
      'Попробуйте ещё раз: этот запуск установил плагины провайдера памяти, и следующий запуск может восстановить эти файлы.',
    transferNoUndoBackup: 'Облачный агент не сохранил резервную копию для отмены.',
    transferNeedsUpdate: 'Этому облачному агенту нужно обновить Hermes, прежде чем он сможет принять перенос.',
    transferNoUndoPoint: 'Облачный агент не сообщил свою точку отмены.'
  },
  providerAuthHealth: {
    signIn: 'Войти',
    refresh: 'Обновить',
    refreshing: 'Обновление…',
    refreshFailed: 'Не удалось обновить. Попробуйте ещё раз.',
    expiredTitle: (label: string) => `Срок входа в ${label} истёк`,
    expiredMessage: (label: string) => `Срок входа в ${label} истёк. Войдите снова, затем нажмите «Обновить».`,
    unreachableTitle: (label: string) => `Проверка ${label} недоступна`,
    unreachableMessage: (label: string) =>
      `Не удалось связаться с ${label}, чтобы проверить вход. Нажмите «Обновить», чтобы повторить.`,
    restored: (label: string) => `${label}: подключение восстановлено.`,
    nativeExpiredBody: (label: string) => `Срок OAuth для ${label} истёк. Нажмите, чтобы войти.`
  }
} satisfies Pick<TranslationOverrides, 'timelineEvents' | 'runtimeErrors' | 'providerAuthHealth'>
