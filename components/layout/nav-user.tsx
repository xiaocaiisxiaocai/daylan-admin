'use client'

import { BellIcon, ChevronsUpDownIcon, LogOutIcon, SettingsIcon, UserIcon } from 'lucide-react'
import Link from 'next/link'

import { useI18n } from '@/components/providers/preferences-provider'
import { useConfirmLeave } from '@/components/providers/unsaved-changes'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getInitials } from '@/lib/format'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { currentUser, type CurrentUser } from '@/config/site'
import { request } from '@/lib/api-client'
import { toastError } from '@/lib/toast'

function UserMenuContent({ user, side }: { user: CurrentUser; side: 'right' | 'bottom' }) {
  const { t } = useI18n()
  const { confirmLeave } = useConfirmLeave()

  const logout = async () => {
    try {
      await request('/api/auth/session', 'DELETE')
    } catch {
      // 会话 Cookie 是 httpOnly，只能由服务端清除；失败时必须告诉用户仍处于登录状态
      toastError(t('userMenu.logoutFailed'))
      return
    }
    // 整页跳转：清掉内存里的列表缓存，下一个使用者不会看到上一个人的数据
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/login')
  }

  return (
    <DropdownMenuContent className="nav-user__menu" side={side} align="end" sideOffset={8}>
      <DropdownMenuGroup>
        <DropdownMenuLabel>
          <span className="nav-user__text">
            <span className="nav-user__name">{user.name}</span>
            <span className="nav-user__email">{user.email}</span>
          </span>
        </DropdownMenuLabel>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem render={<Link href="/settings" />}>
          <UserIcon />
          {t('userMenu.profile')}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings?tab=notifications" />}>
          <BellIcon />
          {t('userMenu.notifications')}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings" />}>
          <SettingsIcon />
          {t('userMenu.settings')}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem variant="destructive" onClick={() => confirmLeave(logout)}>
          <LogOutIcon />
          {t('userMenu.logout')}
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  )
}

function UserAvatar({ user }: { user: CurrentUser }) {
  return (
    <Avatar className="nav-user__avatar">
      <AvatarImage src={user.avatar} alt="" />
      <AvatarFallback className="nav-user__avatar-fallback">{getInitials(user.name)}</AvatarFallback>
    </Avatar>
  )
}

/** 侧边栏底部用户区 */
export function NavUser({ user = currentUser }: { user?: CurrentUser }) {
  const { isMobile } = useSidebar()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="nav-user__trigger" />}>
            <UserAvatar user={user} />
            <span className="nav-user__text">
              <span className="nav-user__name">{user.name}</span>
              <span className="nav-user__email">{user.email}</span>
            </span>
            <ChevronsUpDownIcon className="nav-user__chevron" />
          </DropdownMenuTrigger>
          <UserMenuContent user={user} side={isMobile ? 'bottom' : 'right'} />
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

/** 顶部导航布局下的头像按钮 */
export function UserMenuButton({ user = currentUser }: { user?: CurrentUser }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={user.name} />}>
        <UserAvatar user={user} />
      </DropdownMenuTrigger>
      <UserMenuContent user={user} side="bottom" />
    </DropdownMenu>
  )
}
