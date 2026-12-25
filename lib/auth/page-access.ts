import { can, type Permission } from './permissions'

export type PageAccess = 'allow' | 'login' | 'forbidden'

/** 页面访问决策（纯函数）：没有登记权限点的路由不在这里拦截，由 (admin)/layout 统一要求登录 */
export function decidePageAccess(role: string | null, permission: Permission | undefined): PageAccess {
  if (!permission) return 'allow'
  if (!role) return 'login'
  return can(role, permission) ? 'allow' : 'forbidden'
}
