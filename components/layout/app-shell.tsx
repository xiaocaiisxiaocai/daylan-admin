'use client'

import { BackToTop } from '@/components/advanced/widgets'
import { AppHeader } from '@/components/layout/app-header'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { CommandMenu } from '@/components/layout/command-menu'
import { PreferencesPanel } from '@/components/layout/preferences-panel'
import { ShellProvider } from '@/components/layout/shell-context'
import { useI18n, usePreferences } from '@/components/providers/preferences-provider'
import { UnsavedChangesProvider } from '@/components/providers/unsaved-changes'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import type { UserRole } from '@/lib/users/schema'

/**
 * 应用骨架：根据偏好在「侧边导航」与「顶部导航」两种布局间切换。
 * 页面内容（children）与布局无关，切换布局不需要修改任何页面。
 */
export function AppShell({
  defaultOpen,
  role,
  children,
}: {
  defaultOpen: boolean
  role: UserRole
  children: React.ReactNode
}) {
  const { preferences } = usePreferences()
  const { t } = useI18n()

  const main = (
    <main id="main-content" className="app-main" tabIndex={-1}>
      {children}
    </main>
  )

  return (
    <ShellProvider role={role}>
      <UnsavedChangesProvider>
        <a href="#main-content" className="skip-link">
          {t('app.skipToContent')}
        </a>

        {preferences.layout === 'topnav' ? (
          <div className="app-shell app-shell--topnav">
            <AppHeader layout="topnav" />
            {main}
          </div>
        ) : (
          <SidebarProvider defaultOpen={defaultOpen}>
            <AppSidebar variant={preferences.sidebarVariant} collapsible={preferences.sidebarCollapsible} />
            <SidebarInset className="app-shell__inset">
              <AppHeader layout="sidebar" />
              {main}
            </SidebarInset>
          </SidebarProvider>
        )}

        <CommandMenu />
        <PreferencesPanel />
        <BackToTop />
      </UnsavedChangesProvider>
    </ShellProvider>
  )
}
