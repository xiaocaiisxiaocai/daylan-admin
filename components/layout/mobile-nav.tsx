'use client'

import { MenuIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import { Brand } from '@/components/layout/app-sidebar'
import { useShell } from '@/components/layout/shell-context'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { isNavActive } from '@/config/navigation'

/** 顶部导航布局在小屏下的抽屉菜单 */
export function MobileNav() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const { t } = useI18n()
  const { navigation } = useShell()

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className="mobile-nav__trigger" aria-label={t('header.openMenu')} />}
      >
        <MenuIcon />
      </SheetTrigger>
      <SheetContent side="left" className="mobile-nav">
        <SheetHeader>
          <SheetTitle>
            <Brand compact />
          </SheetTitle>
        </SheetHeader>
        <ScrollArea className="mobile-nav__scroll">
          <nav className="mobile-nav__body">
            {navigation.map((group) => (
              <div key={group.labelKey} className="mobile-nav__group">
                <p className="mobile-nav__label">{t(group.labelKey)}</p>
                {group.items.flatMap((item) =>
                  (item.children?.length ? item.children : [item]).map((leaf) => {
                    const active = isNavActive(pathname, leaf.href, leaf.href === item.href && !!item.children)
                    return (
                      <Link
                        key={leaf.href}
                        href={leaf.href}
                        className="mobile-nav__link"
                        data-active={active}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setOpen(false)}
                      >
                        <item.icon aria-hidden="true" />
                        {t(leaf.titleKey)}
                      </Link>
                    )
                  }),
                )}
              </div>
            ))}
          </nav>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
