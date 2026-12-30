'use client'

import { ChevronDownIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { useShell } from '@/components/layout/shell-context'
import { useI18n } from '@/components/providers/preferences-provider'
import { useConfirmLeave } from '@/components/providers/unsaved-changes'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { isNavActive } from '@/config/navigation'

/** 顶部导航：一级菜单平铺，带子菜单的项使用下拉 */
export function TopNav() {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useI18n()
  const { navigation } = useShell()
  const { confirmLeave } = useConfirmLeave()
  const items = navigation.flatMap((group) => group.items)

  return (
    <nav className="top-nav" aria-label={t('nav.groups.overview')}>
      <ul className="top-nav__list">
        {items.map((item) => {
          const active = isNavActive(pathname, item.href)
          if (!item.children?.length) {
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="top-nav__link"
                  data-active={active}
                  aria-current={active ? 'page' : undefined}
                >
                  <item.icon aria-hidden="true" />
                  {t(item.titleKey)}
                </Link>
              </li>
            )
          }
          return (
            <li key={item.href}>
              <DropdownMenu>
                <DropdownMenuTrigger className="top-nav__link" data-active={active}>
                  <item.icon aria-hidden="true" />
                  {t(item.titleKey)}
                  <ChevronDownIcon className="top-nav__chevron" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="top-nav__menu">
                  <DropdownMenuGroup>
                    {item.children.map((child) => (
                      <DropdownMenuItem key={child.href} onClick={() => confirmLeave(() => router.push(child.href))}>
                        {t(child.titleKey)}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
