import { z } from 'zod'

import { locales } from '@/lib/preferences/config'

export const SETTINGS_TIMEZONES = ['Asia/Shanghai', 'Asia/Tokyo', 'Europe/London', 'America/New_York'] as const
export const NOTIFY_CHANNELS = ['realtime', 'hourly', 'daily'] as const

const ipOrCidr = z.union([z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()])

const isIpList = (value: string) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .every((line) => ipOrCidr.safeParse(line).success)

/** 前后端共用；错误信息是 i18n key，由前端翻译 */
export const settingsSchema = z.object({
  name: z.string().trim().min(1, 'settings.validation.nameRequired').max(64, 'settings.validation.nameTooLong'),
  domain: z
    .string()
    .max(63, 'settings.general.domainHint')
    .regex(/^[a-z0-9-]+$/, 'settings.general.domainHint'),
  timezone: z.enum(SETTINGS_TIMEZONES),
  language: z.enum(locales),
  about: z.string().trim().max(500, 'settings.validation.aboutTooLong'),
  notifyEmail: z.boolean(),
  notifyDigest: z.boolean(),
  notifyMentions: z.boolean(),
  notifyChannel: z.enum(NOTIFY_CHANNELS),
  twoFactor: z.boolean(),
  sessionTimeout: z
    .number('settings.validation.timeoutRange')
    .int('settings.validation.timeoutRange')
    .min(5, 'settings.validation.timeoutRange')
    .max(1440, 'settings.validation.timeoutRange'),
  ipAllowlist: z
    .string()
    .trim()
    .max(4000, 'settings.validation.ipInvalid')
    .refine(isIpList, 'settings.validation.ipInvalid'),
})

export type Settings = z.infer<typeof settingsSchema>
/** 服务端保存的设置，version 用来发现多人同时编辑，见 lib/versioning.ts */
export type SavedSettings = Settings & { version: number }
export type SettingsErrors = Partial<Record<keyof Settings, string>>

export const defaultSettings: Settings = {
  name: 'Acme Studio',
  domain: 'acme',
  timezone: 'Asia/Shanghai',
  language: 'zh-CN',
  about: '',
  notifyEmail: true,
  notifyDigest: false,
  notifyMentions: true,
  notifyChannel: 'realtime',
  twoFactor: false,
  sessionTimeout: 120,
  ipAllowlist: '',
}

export function validateSettings(values: Settings): SettingsErrors {
  const result = settingsSchema.safeParse(values)
  if (result.success) return {}
  const fields = z.flattenError(result.error).fieldErrors as Record<string, string[] | undefined>
  return Object.fromEntries(Object.entries(fields).map(([key, messages]) => [key, messages?.[0]]))
}

/** 每个标签页包含的字段：提交失败时据此切换到出错的标签页 */
export const SETTINGS_TABS = {
  general: ['name', 'domain', 'timezone', 'language', 'about'],
  notifications: ['notifyEmail', 'notifyDigest', 'notifyMentions', 'notifyChannel'],
  security: ['twoFactor', 'sessionTimeout', 'ipAllowlist'],
} as const satisfies Record<string, readonly (keyof Settings)[]>

export type SettingsTab = keyof typeof SETTINGS_TABS

export const settingsTabs = Object.keys(SETTINGS_TABS) as SettingsTab[]

/** 地址栏里的 ?tab=，未知值回退到第一个标签页 */
export function parseSettingsTab(raw: string | null): SettingsTab {
  return settingsTabs.find((tab) => tab === raw) ?? 'general'
}

/** 当前标签页有错误就留在原处，否则去第一个有错误的标签页 */
export function findErrorTab(errors: SettingsErrors, current: SettingsTab): SettingsTab | null {
  const hasError = (tab: SettingsTab) => SETTINGS_TABS[tab].some((key) => errors[key])
  return hasError(current) ? current : (settingsTabs.find(hasError) ?? null)
}
