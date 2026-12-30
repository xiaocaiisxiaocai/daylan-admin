'use client'

import { ChevronRightIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { isNavActive, type NavGroup, type NavItem } from '@/config/navigation'

export function NavMain({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname()
  const { t } = useI18n()
  const { isMobile, setOpenMobile } = useSidebar()

  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false)
  }

  return groups.map((group) => (
    <SidebarGroup key={group.labelKey}>
      <SidebarGroupLabel>{t(group.labelKey)}</SidebarGroupLabel>
      <SidebarMenu>
        {group.items.map((item) =>
          item.children?.length ? (
            <NavCollapsible key={item.href} item={item} pathname={pathname} onNavigate={closeOnMobile} />
          ) : (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                tooltip={t(item.titleKey)}
                isActive={isNavActive(pathname, item.href)}
                render={<Link href={item.href} onClick={closeOnMobile} />}
              >
                <item.icon />
                <span>{t(item.titleKey)}</span>
              </SidebarMenuButton>
              {item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
            </SidebarMenuItem>
          ),
        )}
      </SidebarMenu>
    </SidebarGroup>
  ))
}

function NavCollapsible({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem
  pathname: string
  onNavigate: () => void
}) {
  const { t } = useI18n()
  const active = isNavActive(pathname, item.href)
  const [open, setOpen] = useState(active)
  const [prevActive, setPrevActive] = useState(active)

  // 导航进入该分组时自动展开；用户手动折叠后保持折叠，直到再次进入
  if (active !== prevActive) {
    setPrevActive(active)
    if (active) setOpen(true)
  }

  // 直接渲染成 <li>：外面再包一层 <div> 会让 <ul> 的子元素不是 <li>，读屏器无法正确播报列表
  return (
    <Collapsible data-slot="sidebar-menu-item" render={<SidebarMenuItem />} open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger render={<SidebarMenuButton tooltip={t(item.titleKey)} isActive={active} />}>
        <item.icon />
        <span>{t(item.titleKey)}</span>
        <ChevronRightIcon className="nav-collapse__chevron" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {item.children?.map((child) => (
            <SidebarMenuSubItem key={child.href}>
              <SidebarMenuSubButton
                isActive={isNavActive(pathname, child.href, child.href === item.href)}
                render={<Link href={child.href} onClick={onNavigate} />}
              >
                <span>{t(child.titleKey)}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}
