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
    randomArtwork: 'Случайное изображение'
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
    filesEmpty: 'Здесь появятся файлы из этого чата'
  },
  tabs: {
    moreTabs: count => `Ещё ${count} ${RU_PLURAL(count, 'вкладка', 'вкладки', 'вкладок')}`,
    openInThisPanel: 'Открыть в этой панели',
    morePanelActions: 'Другие действия панели',
    closeToolTabs: 'Закрыть вкладки инструментов',
    scrollLeft: 'Прокрутить вкладки влево',
    scrollRight: 'Прокрутить вкладки вправо'
  }
}
