import type { Settings } from '@/lib/settings/schema'
import type { User } from '@/lib/users/schema'

import type { AuditChange, AuditValue } from './schema'

/** 字段名 → 是否把修改前后的内容写进日志。用 Record 声明，新增字段时漏登记会报类型错误 */
type FieldPolicy = 'value' | 'name-only'

const USER_FIELDS: Record<Exclude<keyof User, 'id' | 'createdAt' | 'lastActiveAt' | 'version'>, FieldPolicy> = {
  name: 'value',
  email: 'value',
  phone: 'value',
  department: 'value',
  role: 'value',
  status: 'value',
  bio: 'name-only',
}

const SETTINGS_FIELDS: Record<keyof Settings, FieldPolicy> = {
  name: 'value',
  domain: 'value',
  timezone: 'value',
  language: 'value',
  about: 'name-only',
  notifyEmail: 'value',
  notifyDigest: 'value',
  notifyMentions: 'value',
  notifyChannel: 'value',
  twoFactor: 'value',
  sessionTimeout: 'value',
  ipAllowlist: 'name-only',
}

function diff<Key extends string>(
  before: Partial<Record<Key, AuditValue>>,
  after: Partial<Record<Key, AuditValue>>,
  fields: Record<Key, FieldPolicy>,
): AuditChange[] {
  // 没填的字段可能是 undefined 或空串，不算改动
  const read = (value: AuditValue | undefined): AuditValue => (value === undefined || value === '' ? null : value)
  return (Object.keys(fields) as Key[]).flatMap((field) => {
    const from = read(before[field])
    const to = read(after[field])
    if (from === to) return []
    return [fields[field] === 'value' ? { field, from, to } : { field }]
  })
}

export const diffUser = (before: User, after: User) => diff(before, after, USER_FIELDS)
export const diffSettings = (before: Settings, after: Settings) => diff(before, after, SETTINGS_FIELDS)
