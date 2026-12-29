import type { TranslationOverride } from '@hermes/shared/i18n'

import type { PluginUpdateTranslations } from './types_plugin_update'

/** 更新已安装插件的文案（插件页）：目录重新固定的授权与安全扫描覆盖。 */
export const zhPluginUpdate: TranslationOverride<PluginUpdateTranslations> = {
  capabilitiesTitle: '主机能力',
  pinInspectionFailed: (pin: string, reason: string) => `无法检查提交 ${pin}：${reason}`,
  pinInspectionMismatch: (pin: string) => `尚未检查提交 ${pin}，请重新检查后再安装`,
  updateToPin: (sha: string) => `更新到 ${sha}`,
  updateFailed: (name: string) => `无法更新 ${name}`,
  updateDesktopHalfFailed: (name: string, reason: string) => `${name} 已在 Hermes 中更新，但此应用中的页面未更新：${reason}`,
  updated: (name: string) => `${name} 已更新到当前目录固定提交，重启网关后生效`,
  updateConsentTitle: (name: string) => `${name} 请求更多权限`,
  updateConsentBody: (name: string, sha: string) =>
    `${name} 的新目录固定提交（${sha}）增加了已安装版本没有的功能面，只有在你信任它们时才应用：`,
  updateConsentConfirm: '应用更新',
  updateScanTitle: (name: string) => `安全扫描标记了 ${name}`,
  updateScanBody: (name: string, count: number) =>
    `${name} 的更新得到了谨慎判定（${count} 个发现），每次更新都会扫描，只有在你信任来源时才应用：`,
  updateScanMore: (count: number) => `+ 还有 ${count} 个`,
  updateScanConfirm: '仍然更新',
  updateScanBlocked: (name: string) => `安全扫描阻止了 ${name} 的更新（危险判定），无法覆盖`,
  updatedGit: (name: string) => `${name} 已更新到最新提交`,
  folderAccess: {
    title: '文件夹访问',
    hint: (name: string) => `${name} 可以读取和修改这些文件夹中的文件，撤销后立即生效`,
    revoke: '撤销',
    revokeLabel: (path: string) => `撤销对 ${path} 的访问`,
    revoked: (name: string, path: string) => `${name} 已无法再使用 ${path}`,
    revokeFailed: (name: string) => `无法撤销 ${name} 的文件夹访问`,
    pickerTitle: (name: string) => `为 ${name} 选择文件夹`,
    pickerButton: '允许访问',
    refusedProtected: (name: string) =>
      `${name} 不能使用该文件夹：其中包含 Hermes 的设置、密钥或插件数据，请选择不包含这些内容的文件夹`,
    loadFailed: (name: string) => `无法加载与 ${name} 共享的文件夹`
  }
}
