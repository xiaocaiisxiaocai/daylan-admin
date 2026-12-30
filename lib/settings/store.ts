import 'server-only'

import { defaultSettings, type SavedSettings, type Settings } from './schema'

/**
 * 演示用内存数据源（服务重启后重置），接入真实后端时替换本文件即可。
 * 这里只负责保存：两步验证、会话超时、IP 白名单等策略需要在登录与接口层另行执行，保存后不会自动生效。
 */
const globalStore = globalThis as unknown as { __settings?: SavedSettings }

export function getSettings(): SavedSettings {
  return globalStore.__settings ?? { ...defaultSettings, version: 1 }
}

export function saveSettings(settings: Settings): SavedSettings {
  const next = { ...settings, version: getSettings().version + 1 }
  globalStore.__settings = next
  return next
}
