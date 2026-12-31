import type { StatusTone } from '@/components/common/status-badge'
import type { AuditAction, AuditEntry, AuditValue } from '@/lib/audit/schema'
import { localeLabels, type MessageKey, type Translate } from '@/lib/i18n'
import type { Locale } from '@/lib/preferences/config'

export const actionTone: Record<AuditAction, StatusTone> = {
  'user-create': 'success',
  'user-import': 'success',
  'user-update': 'info',
  'settings-update': 'info',
  'user-delete': 'danger',
}

const SETTINGS_LABELS: Record<string, MessageKey> = {
  name: 'settings.general.name',
  domain: 'settings.general.domain',
  timezone: 'settings.general.timezone',
  language: 'settings.general.language',
  about: 'settings.general.about',
  notifyEmail: 'settings.notifications.email',
  notifyDigest: 'settings.notifications.digest',
  notifyMentions: 'settings.notifications.mentions',
  notifyChannel: 'settings.notifications.channel',
  twoFactor: 'settings.security.twoFactor',
  sessionTimeout: 'settings.security.sessionTimeout',
  ipAllowlist: 'settings.security.ipAllowlist',
}

export const fieldLabel = (action: AuditAction, field: string, t: Translate) =>
  t(action === 'settings-update' ? SETTINGS_LABELS[field] : (`users.fields.${field}` as MessageKey))

/** 选项的值 → 名称的 i18n 前缀 */
const OPTION_LABELS: Record<string, string> = {
  role: 'users.roles',
  status: 'users.statuses',
  department: 'users.departments',
  notifyChannel: 'settings.notifications.channels',
}

export function valueText(field: string, value: AuditValue | undefined, t: Translate): string {
  if (value === null || value === undefined) return t('audit.blank')
  if (typeof value === 'boolean') return t(value ? 'audit.on' : 'audit.off')
  if (field === 'language') return localeLabels[value as Locale] ?? String(value)
  if (OPTION_LABELS[field]) return t(`${OPTION_LABELS[field]}.${value}` as MessageKey)
  return String(value)
}

/** 操作对象：单个用户写姓名，多个写「甲 等 3 人」 */
export function targetText(entry: AuditEntry, t: Translate): string {
  if (entry.action === 'settings-update') return t('settings.title')
  const name = entry.targets[0]?.name ?? ''
  return entry.count > 1 ? t('audit.targets', { name, count: entry.count }) : name
}

/** 改动的字段名，用于列表与导出 */
export const changesText = (entry: AuditEntry, t: Translate, locale: Locale) =>
  entry.changes.map(({ field }) => fieldLabel(entry.action, field, t)).join(locale === 'zh-CN' ? '、' : ', ')
