import type { GatewayAutostartCopy } from './types_gateway_autostart'

export const zhHantGatewayAutostart: GatewayAutostartCopy = {
  sectionTitle: '啟動',
  title: '登入時在背景執行 Hermes',
  tooltip: '不必開啟應用程式，排程工作與手機連線也能運作。若關閉此項，請在登入後開啟 Hermes 才能使用它們。',
  changeLater: '你可以隨時在「設定 → 閘道」中變更此項。',
  infoLabel: '關於在背景執行 Hermes',
  status: {
    updating: '正在更新…',
    activeLaunchd: '已啟用 · macOS LaunchAgent',
    activeSystemd: '已啟用 · systemd 使用者服務',
    activeWindows: '已啟用 · Windows 登入啟動項目',
    activeGeneric: '已啟用 · 已安裝登入服務'
  },
  applyFailed: '無法開啟背景執行。你可以稍後在設定中變更。',
  loadFailed: '無法讀取背景執行設定',
  saveFailed: '無法變更背景執行設定',
  unavailable: {
    managed: '此項由你的系統設定管理，Hermes 無法在此變更。',
    aliasUnavailable:
      '請在 Windows「設定 > 應用程式 > 進階應用程式設定 > 應用程式執行別名」中開啟 Hermes 應用程式執行別名，然後再試一次。',
    container: 'Hermes 在容器中執行時無法使用。',
    unsupported: '這台電腦無法在登入時於背景執行 Hermes。'
  }
}
