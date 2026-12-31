import type { UserRole } from '@/lib/users/schema'

/** 操作类型，前后端共用；名称见语言包 audit.actions */
export const AUDIT_ACTIONS = ['user-create', 'user-update', 'user-delete', 'user-import', 'settings-update'] as const
export type AuditAction = (typeof AUDIT_ACTIONS)[number]

/** 只保留最近这么多条，更早的自动清除 */
export const AUDIT_MAX_ENTRIES = 1000
/** 列表接口每条最多返回这么多个对象（一次可导入 500 人），总数见 count */
export const AUDIT_MAX_TARGETS = 100

/** 被操作的用户。保存当时的姓名与邮箱：用户改名或删除后，日志仍能看出是谁 */
export type AuditTarget = { id: string; name: string; email: string }
export type AuditValue = string | number | boolean | null
/** 没有 from / to 表示只记录「改过」：备注、IP 白名单等较长或敏感的内容不写进日志 */
export type AuditChange = { field: string; from?: AuditValue; to?: AuditValue }

export type AuditEntry = {
  /** 递增序号，同一毫秒内的多条记录也能保持先后顺序 */
  id: number
  at: string
  action: AuditAction
  /** 所有人共用一个口令，只能记到角色；接入真实账号后在这里加上用户 id */
  actor: UserRole
  targets: AuditTarget[]
  /** 涉及的用户数；修改设置时为 0 */
  count: number
  changes: AuditChange[]
}
