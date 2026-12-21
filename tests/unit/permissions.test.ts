import { describe, expect, it } from 'vitest'

import { PERMISSIONS, ROLE_PERMISSIONS, ForbiddenError, assertCan, can, canAll, canAny } from '@/lib/auth/permissions'
import { filterNavigation, findRoutePermission, navigation } from '@/config/navigation'

describe('can / 失败时一律拒绝', () => {
  it('未登录、未知角色、原型链上的名字都没有任何权限', () => {
    expect(can(null, 'users:view')).toBe(false)
    expect(can(undefined, 'users:view')).toBe(false)
    expect(can('', 'users:view')).toBe(false)
    expect(can('superuser', 'users:view')).toBe(false)
    expect(can('constructor', 'users:view')).toBe(false)
    expect(can('__proto__', 'users:view')).toBe(false)
  })
  it('管理员拥有全部权限点', () => {
    for (const permission of PERMISSIONS) expect(can('admin', permission)).toBe(true)
  })
  it('访客只读：不能创建、更新、删除用户，也不能进入设置与审计', () => {
    expect(can('viewer', 'users:view')).toBe(true)
    for (const permission of ['users:create', 'users:update', 'users:delete', 'settings:view', 'settings:update', 'audit:view'] as const) {
      expect(can('viewer', permission)).toBe(false)
    }
  })
  it('编辑可创建和更新但不能删除，也不能修改系统设置', () => {
    expect(can('editor', 'users:create')).toBe(true)
    expect(can('editor', 'users:update')).toBe(true)
    expect(can('editor', 'users:delete')).toBe(false)
    expect(can('editor', 'settings:update')).toBe(false)
  })
  it('角色表里不存在未登记的权限点', () => {
    for (const permissions of Object.values(ROLE_PERMISSIONS)) {
      for (const permission of permissions) expect(PERMISSIONS).toContain(permission)
    }
  })
})

describe('canAny / canAll / assertCan', () => {
  it('组合判断', () => {
    expect(canAny('viewer', ['users:delete', 'users:view'])).toBe(true)
    expect(canAny('viewer', ['users:delete'])).toBe(false)
    expect(canAll('editor', ['users:view', 'users:create'])).toBe(true)
    expect(canAll('editor', ['users:view', 'users:delete'])).toBe(false)
    expect(canAny('admin', [])).toBe(false)
  })
  it('assertCan 无权限时抛出 403', () => {
    expect(() => assertCan('admin', 'users:delete')).not.toThrow()
    try {
      assertCan('viewer', 'users:delete')
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(ForbiddenError)
      expect((error as ForbiddenError).status).toBe(403)
    }
    expect(() => assertCan(null, 'dashboard:view')).toThrow(ForbiddenError)
  })
})

describe('filterNavigation', () => {
  const hrefs = (role: string | null) => filterNavigation(navigation, role).flatMap((g) => g.items.map((i) => i.href))

  it('管理员看到全部菜单', () => {
    expect(hrefs('admin')).toEqual(navigation.flatMap((g) => g.items.map((i) => i.href)))
  })
  it('访客看不到系统设置；整组被隐藏时分组也不再出现', () => {
    expect(hrefs('viewer')).not.toContain('/settings')
    expect(hrefs('viewer')).toContain('/users')
    expect(filterNavigation(navigation, 'viewer').some((g) => g.items.length === 0)).toBe(false)
  })
  it('未登录看不到任何菜单', () => {
    expect(filterNavigation(navigation, null)).toEqual([])
  })
  it('不修改原始菜单配置', () => {
    const before = JSON.stringify(navigation.map((g) => g.items.map((i) => i.href)))
    filterNavigation(navigation, 'viewer')
    expect(JSON.stringify(navigation.map((g) => g.items.map((i) => i.href)))).toBe(before)
  })
})

describe('findRoutePermission', () => {
  it('按最长前缀匹配，子路由继承父级权限', () => {
    expect(findRoutePermission('/users')).toBe('users:view')
    expect(findRoutePermission('/users/anything')).toBe('users:view')
    expect(findRoutePermission('/components/advanced')).toBe('components:view')
    expect(findRoutePermission('/settings')).toBe('settings:view')
  })
  it('未登记的路由返回 undefined', () => {
    expect(findRoutePermission('/unknown')).toBeUndefined()
  })
})
