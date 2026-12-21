'use client'

import { SearchIcon, SlidersHorizontalIcon } from 'lucide-react'
import Link from 'next/link'

import { NotificationCenter } from '@/components/advanced/notification-center'
import { Shortcut } from '@/components/common/shortcut'
import { AppBreadcrumbs } from '@/components/layout/app-breadcrumbs'
import { Brand } from '@/components/layout/app-sidebar'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { MobileNav } from '@/components/layout/mobile-nav'
import { UserMenuButton } from '@/components/layout/nav-user'
import { useShell } from '@/components/layout/shell-context'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { TopNav } from '@/components/layout/top-nav'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { LayoutMode } from '@/lib/preferences/config'

export function AppHeader({ layout }: { layout: LayoutMode }) {
  const { t } = useI18n()
  const { setCommandOpen, setPreferencesOpen } = useShell()

  return (
    <header className="app-header" data-layout={layout}>
      {layout === 'sidebar' ? (
        <>
          <SidebarTrigger aria-label={t('header.toggleSidebar')} />
          <Separator orientation="vertical" className="app-header__divider" />
          <div className="app-header__breadcrumb">
            <AppBreadcrumbs />
          </div>
        </>
      ) : (
        <>
          <MobileNav />
          <Link href="/dashboard" className="app-header__brand">
            <Brand compact />
          </Link>
          <TopNav />
        </>
      )}

      <div className="app-header__actions">
        <Button variant="outline" className="app-header__search" onClick={() => setCommandOpen(true)}>
          <span className="app-header__search-label">
            <SearchIcon data-icon="inline-start" />
            {t('header.search')}
          </span>
          <Shortcut keys={['mod', 'K']} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="app-header__search-icon"
          aria-label={t('header.searchShort')}
          onClick={() => setCommandOpen(true)}
        >
          <SearchIcon />
        </Button>
        <NotificationCenter />
        <LanguageSwitcher />
        <ThemeToggle />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('header.preferences')}
                onClick={() => setPreferencesOpen(true)}
              />
            }
          >
            <SlidersHorizontalIcon />
          </TooltipTrigger>
          <TooltipContent>{t('header.preferences')}</TooltipContent>
        </Tooltip>
        {layout === 'topnav' ? <UserMenuButton /> : null}
      </div>
    </header>
  )
}
