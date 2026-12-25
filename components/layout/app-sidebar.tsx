'use client'

import Link from 'next/link'

import { NavMain } from '@/components/layout/nav-main'
import { NavUser } from '@/components/layout/nav-user'
import { useShell } from '@/components/layout/shell-context'
import { useI18n } from '@/components/providers/preferences-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import type { SidebarCollapsible, SidebarVariant } from '@/lib/preferences/config'

export function AppSidebar({
  variant,
  collapsible,
}: {
  variant: SidebarVariant
  collapsible: SidebarCollapsible
}) {
  const { t } = useI18n()
  const { navigation } = useShell()
  return (
    <Sidebar variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/dashboard" />}>
              <Brand />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={navigation} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail aria-label={t('header.toggleSidebar')} title={t('header.toggleSidebar')} />
    </Sidebar>
  )
}

export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n()
  return (
    <span className="brand">
      <span className="brand__mark" aria-hidden="true">
        {t('app.shortName')}
      </span>
      {compact ? (
        <span className="brand__name">{t('app.name')}</span>
      ) : (
        <span className="brand__text">
          <span className="brand__name">{t('app.name')}</span>
          <span className="brand__meta">{t('app.workspace')}</span>
        </span>
      )}
    </span>
  )
}
