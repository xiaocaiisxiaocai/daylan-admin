import {
  BlocksIcon,
  LayoutDashboardIcon,
  PaletteIcon,
  ScrollTextIcon,
  SettingsIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'

import { can, type Permission } from '@/lib/auth/permissions'
import type { MessageKey } from '@/lib/i18n'

export type NavLeaf = {
  /** 文案使用 i18n key，菜单随语言切换 */
  titleKey: MessageKey
  href: string
  /** 访问该页面所需的权限点；子项未声明时继承父项。未声明且父项也未声明的页面对所有人可见 */
  permission?: Permission
}

export type NavItem = NavLeaf & {
  icon: LucideIcon
  badge?: string
  keywords?: string[]
  children?: NavLeaf[]
}

export type NavGroup = {
  labelKey: MessageKey
  items: NavItem[]
}

/**
 * 菜单即路由表：侧边栏、顶部导航、面包屑、命令面板都从这里派生。
 * 新增页面时只需在此登记一次。
 */
export const navigation: NavGroup[] = [
  {
    labelKey: 'nav.groups.overview',
    items: [
      {
        titleKey: 'nav.dashboard',
        href: '/dashboard',
        permission: 'dashboard:view',
        icon: LayoutDashboardIcon,
        keywords: ['dashboard', 'overview', '首页', '仪表盘'],
      },
    ],
  },
  {
    labelKey: 'nav.groups.business',
    items: [
      {
        titleKey: 'nav.users',
        href: '/users',
        permission: 'users:view',
        icon: UsersIcon,
        keywords: ['users', 'members', '成员', '用户'],
      },
    ],
  },
  {
    labelKey: 'nav.groups.library',
    items: [
      {
        titleKey: 'nav.componentLibrary',
        href: '/components',
        permission: 'components:view',
        icon: BlocksIcon,
        badge: '150+',
        keywords: ['components', 'ui', '组件', '控件', '3d', 'three', '动效', 'motion'],
        children: [
          { titleKey: 'nav.components', href: '/components' },
          { titleKey: 'nav.componentsBasic', href: '/components/basic' },
          { titleKey: 'nav.componentsForm', href: '/components/form' },
          { titleKey: 'nav.componentsData', href: '/components/data' },
          { titleKey: 'nav.componentsFeedback', href: '/components/feedback' },
          { titleKey: 'nav.componentsOverlay', href: '/components/overlay' },
          { titleKey: 'nav.componentsNavigation', href: '/components/navigation' },
          { titleKey: 'nav.componentsBusiness', href: '/components/business' },
          { titleKey: 'nav.componentsDatetime', href: '/components/datetime' },
          { titleKey: 'nav.componentsCharts', href: '/components/charts' },
          { titleKey: 'nav.componentsEditors', href: '/components/editors' },
          { titleKey: 'nav.componentsMedia', href: '/components/media' },
          { titleKey: 'nav.componentsAdvanced', href: '/components/advanced' },
          { titleKey: 'nav.componentsEffects', href: '/components/effects' },
        ],
      },
    ],
  },
  {
    labelKey: 'nav.groups.system',
    items: [
      {
        titleKey: 'nav.settings',
        href: '/settings',
        permission: 'settings:view',
        icon: SettingsIcon,
        keywords: ['settings', '设置'],
      },
      {
        titleKey: 'nav.audit',
        href: '/audit',
        permission: 'audit:view',
        icon: ScrollTextIcon,
        keywords: ['audit', 'log', 'history', '日志', '记录', '审计'],
      },
      {
        titleKey: 'nav.designSystem',
        href: '/design-system',
        permission: 'design-system:view',
        icon: PaletteIcon,
        keywords: ['design', 'tokens', 'ui', '规范'],
      },
    ],
  },
]

export function isNavActive(pathname: string, href: string, exact = false) {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function findNavTrail(pathname: string): { group?: NavGroup; item?: NavItem; leaf?: NavLeaf } {
  for (const group of navigation) {
    for (const item of group.items) {
      if (!isNavActive(pathname, item.href)) continue
      const leaf = item.children?.find((child) => child.href !== item.href && isNavActive(pathname, child.href))
      return { group, item, leaf }
    }
  }
  return {}
}

/** 按角色过滤菜单：隐藏无权访问的页面，子项全部被过滤的分组整体隐藏 */
export function filterNavigation(groups: NavGroup[], role: string | null | undefined): NavGroup[] {
  const allowed = (permission?: Permission) => !permission || can(role, permission)
  return groups
    .map((group) => ({
      ...group,
      items: group.items
        .filter((item) => allowed(item.permission))
        .map((item) => ({
          ...item,
          children: item.children?.filter((child) => allowed(child.permission ?? item.permission)),
        })),
    }))
    .filter((group) => group.items.length > 0)
}

/** 路由所需的权限点（取最长匹配的菜单项）；未登记的路由返回 undefined，由调用方决定默认策略 */
export function findRoutePermission(pathname: string): Permission | undefined {
  let best: { length: number; permission?: Permission } | undefined
  for (const group of navigation) {
    for (const item of group.items) {
      const candidates = [{ href: item.href, permission: item.permission }, ...(item.children ?? []).map((c) => ({ href: c.href, permission: c.permission ?? item.permission }))]
      for (const { href, permission } of candidates) {
        if (isNavActive(pathname, href) && (!best || href.length > best.length)) best = { length: href.length, permission }
      }
    }
  }
  return best?.permission
}
