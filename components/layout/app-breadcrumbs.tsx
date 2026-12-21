'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Fragment } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { findNavTrail } from '@/config/navigation'

type Crumb = { title: string; href?: string }

function useCrumbs(): Crumb[] {
  const pathname = usePathname()
  const { t } = useI18n()
  const { group, item, leaf } = findNavTrail(pathname)
  const crumbs: Crumb[] = []
  if (group) crumbs.push({ title: t(group.labelKey) })
  if (item) crumbs.push({ title: t(item.titleKey), href: leaf ? item.href : undefined })
  if (leaf) crumbs.push({ title: t(leaf.titleKey) })
  // 分组名与菜单名相同时（如「组件库 / 组件库」）只保留一级，保留可点击的那一个
  return crumbs.filter((crumb, index) => crumb.title !== crumbs[index + 1]?.title || crumb.href)
}

export function AppBreadcrumbs() {
  const crumbs = useCrumbs()
  if (!crumbs.length) return null

  return (
    <Breadcrumb className="app-header__breadcrumb">
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1
          return (
            <Fragment key={`${crumb.title}-${index}`}>
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{crumb.title}</BreadcrumbPage>
                ) : crumb.href ? (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.title}</BreadcrumbLink>
                ) : (
                  <span>{crumb.title}</span>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export function MobilePageTitle() {
  const crumbs = useCrumbs()
  const current = crumbs.at(-1)
  if (!current) return null
  return <span className="app-header__title-mobile">{current.title}</span>
}
