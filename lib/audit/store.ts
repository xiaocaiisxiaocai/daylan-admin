import 'server-only'

import { getRole } from '@/lib/auth/session'
import type { User } from '@/lib/users/schema'

import { AUDIT_MAX_ENTRIES, type AuditAction, type AuditChange, type AuditEntry } from './schema'

/**
 * 操作日志的内存数据源（服务重启后清空，多实例之间不共享），接入数据库时替换本文件即可。
 * 日志只增不改，也不提供删除接口；接入数据库后，写日志要和业务改动放在同一个事务里。
 */
const globalStore = globalThis as unknown as { __audit?: { entries: AuditEntry[]; nextId: number } }
const store = (globalStore.__audit ??= { entries: [], nextId: 1 })

/** 从新到旧 */
export function listAudit(): readonly AuditEntry[] {
  return store.entries
}

/** 在接口里、改动成功之后调用；失败或被拒绝的请求不记录 */
export function recordAudit(request: Request, action: AuditAction, detail: { users?: readonly User[]; changes?: AuditChange[] } = {}) {
  const role = getRole(request)
  if (!role) throw new Error('recordAudit must be called after requirePermission')
  const targets = (detail.users ?? []).map(({ id, name, email }) => ({ id, name, email }))
  store.entries.unshift({
    id: store.nextId++,
    at: new Date().toISOString(),
    action,
    actor: role,
    targets,
    count: targets.length,
    changes: detail.changes ?? [],
  })
  if (store.entries.length > AUDIT_MAX_ENTRIES) store.entries.length = AUDIT_MAX_ENTRIES
}
