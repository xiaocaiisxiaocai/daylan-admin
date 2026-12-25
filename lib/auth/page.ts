import 'server-only'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { can, type Permission } from './permissions'
import { getRole } from './session'

/**
 * 页面 / 布局里的访问校验，返回当前角色。
 * 根目录的 proxy.ts 已先拦截一次（能带上登录后的返回地址），这里是可靠的第二道：
 * 未登记到菜单的新页面、已注销的会话都由它挡住。直接读取数据的页面应传入所需权限点。
 */
export async function requirePageRole(permission?: Permission) {
  const role = getRole({ headers: await headers() })
  if (!role) redirect('/login')
  if (permission && !can(role, permission)) redirect('/forbidden')
  return role
}
