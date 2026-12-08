import type { GatewayAutostartCopy } from './types_gateway_autostart'

export const zhGatewayAutostart: GatewayAutostartCopy = {
  sectionTitle: '启动',
  title: '登录时在后台运行 Hermes',
  tooltip: '无需打开应用，定时任务和手机连接也能正常工作，关闭此项后，需要在登录后打开 Hermes 才能使用它们',
  changeLater: '你可以随时在“设置 → 网关”中更改此项',
  infoLabel: '关于在后台运行 Hermes',
  status: {
    updating: '正在更新…',
    activeLaunchd: '已启用 · macOS LaunchAgent',
    activeSystemd: '已启用 · systemd 用户服务',
    activeWindows: '已启用 · Windows 登录启动项',
    activeGeneric: '已启用 · 已安装登录服务'
  },
  applyFailed: '无法开启后台运行，你可以稍后在设置中更改',
  loadFailed: '无法读取后台运行设置',
  saveFailed: '无法更改后台运行设置',
  unavailable: {
    managed: '此项由你的系统配置管理，Hermes 无法在此更改',
    aliasUnavailable: '请在 Windows 设置 > 应用 > 高级应用设置 > 应用执行别名中开启 Hermes 应用执行别名，然后重试',
    container: 'Hermes 在容器中运行时不可用',
    unsupported: '这台电脑无法在登录时于后台运行 Hermes'
  }
}
