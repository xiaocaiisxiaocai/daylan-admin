'use client'

import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react'

import { filterNavigation, navigation, type NavGroup } from '@/config/navigation'
import { can, type Permission } from '@/lib/auth/permissions'
import type { UserRole } from '@/lib/users/schema'

type ShellContextValue = {
  role: UserRole
  /** 当前角色可见的菜单；侧边栏、顶部导航、抽屉、命令面板都用它，不要直接渲染完整的 navigation */
  navigation: NavGroup[]
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  preferencesOpen: boolean
  setPreferencesOpen: (open: boolean) => void
}

const ShellContext = createContext<ShellContextValue | null>(null)

/** 壳层全局 UI 状态：命令面板、偏好面板。全局快捷键在这里统一注册。 */
export function ShellProvider({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const [commandOpen, setCommandOpen] = useState(false)
  const [preferencesOpen, setPreferencesOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setCommandOpen((value) => !value)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const value = useMemo(
    () => ({
      role,
      navigation: filterNavigation(navigation, role),
      commandOpen,
      setCommandOpen,
      preferencesOpen,
      setPreferencesOpen,
    }),
    [role, commandOpen, preferencesOpen],
  )

  return <ShellContext value={value}>{children}</ShellContext>
}

/** 当前角色有没有某个权限点：用来决定是否显示按钮。只是体验优化，真正的校验在接口里 */
export function useCan() {
  const { role } = useShell()
  return useCallback((permission: Permission) => can(role, permission), [role])
}

export function useShell() {
  const context = use(ShellContext)
  if (!context) throw new Error('useShell must be used within ShellProvider')
  return context
}
