/**
 * 角色与权限点（RBAC）
 * ------------------------------------------------------------------
 * 纯函数，无 I/O，前后端共用：
 *  - 服务端（接口、Server Action）：每个受保护操作先 assertCan(session.user.role, '…')，这是真正的访问控制；
 *  - 前端：用 can() 决定是否显示菜单 / 按钮，只是体验优化，不能代替服务端校验。
 *
 * 原则：失败时一律拒绝。未登录（role 为空）、角色未知、权限点未知，结果都是 false。
 * 新增页面或操作时：先在 PERMISSIONS 登记权限点，再分配给角色，最后在 config/navigation.ts 与接口里使用。
 */
import type { UserRole } from '@/lib/users/schema'

export const PERMISSIONS = [
  'dashboard:view',
  'users:view',
  'users:create',
  'users:update',
  'users:delete',
  'components:view',
  'settings:view',
  'settings:update',
  'design-system:view',
  'audit:view',
] as const

export type Permission = (typeof PERMISSIONS)[number]

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  admin: PERMISSIONS,
  editor: [
    'dashboard:view',
    'users:view',
    'users:create',
    'users:update',
    'components:view',
    'settings:view',
    'design-system:view',
  ],
  viewer: ['dashboard:view', 'users:view', 'components:view', 'design-system:view'],
}

export class ForbiddenError extends Error {
  readonly status = 403
  constructor(permission: Permission) {
    super(`Forbidden: ${permission}`)
    this.name = 'ForbiddenError'
  }
}

function permissionsOf(role: string | null | undefined): readonly Permission[] {
  if (!role || !Object.hasOwn(ROLE_PERMISSIONS, role)) return []
  return ROLE_PERMISSIONS[role as UserRole]
}

export function can(role: string | null | undefined, permission: Permission): boolean {
  return permissionsOf(role).includes(permission)
}

export function canAny(role: string | null | undefined, permissions: readonly Permission[]) {
  return permissions.some((permission) => can(role, permission))
}

export function canAll(role: string | null | undefined, permissions: readonly Permission[]) {
  return permissions.every((permission) => can(role, permission))
}

/** 服务端使用：无权限时抛出 ForbiddenError，由接口层转换为 403 */
export function assertCan(role: string | null | undefined, permission: Permission): void {
  if (!can(role, permission)) throw new ForbiddenError(permission)
}
