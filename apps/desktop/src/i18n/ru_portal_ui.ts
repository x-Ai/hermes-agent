import { RU_PLURAL } from './ru_plural'
import type { PortalUiCopy } from './types_portal_ui'

export const ruPortalUi: PortalUiCopy = {
  directory: {
    yourAgents: 'Ваши агенты',
    aiAccountsKeys: 'ИИ-аккаунты и ключи',
    aiAccountsKeysMeta: 'Общие для всех ваших агентов. Управляются в настройках.',
    openInSettings: 'Открыть в настройках'
  },
  avatar: {
    artworkTitle: 'Изображение',
    artworkDescription: 'Выберите для этого агента одну из 256 цианотипий и режим маски.',
    removePhoto: 'Удалить фото',
    invert: 'Инвертировать',
    randomArtwork: 'Случайное изображение',
    chooseArtwork: 'Выбрать изображение',
    done: 'Готово',
    uploadPhoto: 'Загрузить фото',
    uploading: 'Загрузка…',
    couldNotSavePhoto: 'Не удалось сохранить это фото.'
  },
  sidebar: {
    activityNotifications: 'Уведомления об активности',
    removeFromProject: 'Убрать из проекта',
    removedFromProject: 'Убрано из проекта.',
    movedToProject: name => `Перемещено в ${name}.`,
    newProject: 'Новый проект…',
    releaseToCollapse: 'Отпустите, чтобы свернуть'
  },
  background: {
    none: 'Без фона',
    scrollLeft: 'Прокрутить фоны влево',
    scrollRight: 'Прокрутить фоны вправо'
  },
  overview: {
    label: 'Обзор',
    review: 'Проверить',
    filesEmpty: 'Здесь появятся файлы из этого чата',
    status: {
      background: 'Работает в фоне',
      'needs-you': 'Нужно ваше участие',
      offline: 'Не в сети',
      ready: 'Готов',
      'still-working': 'Всё ещё работает',
      thinking: 'Думает',
      working: 'Работает'
    }
  },
  tabs: {
    moreTabs: count => `Ещё ${count} ${RU_PLURAL(count, 'вкладка', 'вкладки', 'вкладок')}`,
    openInThisPanel: 'Открыть в этой панели',
    browser: 'Браузер',
    morePanelActions: 'Другие действия панели',
    closeToolTabs: 'Закрыть вкладки инструментов',
    scrollLeft: 'Прокрутить вкладки влево',
    scrollRight: 'Прокрутить вкладки вправо'
  }
}
