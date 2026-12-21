'use client'

import Link from 'next/link'
import { ArrowRightIcon } from 'lucide-react'

import { PageHeader } from '@/components/common/page-header'
import { useI18n } from '@/components/providers/preferences-provider'
import { Badge } from '@/components/ui/badge'
import { showcaseCategories, showcaseRegistry, showcaseTotal } from '@/lib/showcase/registry'

export function ShowcaseOverview() {
  const { t } = useI18n()

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('showcase.eyebrow')}
        title={t('showcase.overviewTitle')}
        description={t('showcase.overviewDesc')}
        actions={<Badge variant="secondary">{t('showcase.count', { count: showcaseTotal })}</Badge>}
      />

      <ul className="showcase-overview">
        {showcaseCategories.map((key) => {
          const { icon: Icon, components } = showcaseRegistry[key]
          return (
            <li key={key}>
              <Link href={`/components/${key}`} className="category-card">
                <div className="category-card__head">
                  <span className="category-card__icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="category-card__count">{t('showcase.count', { count: components.length })}</span>
                </div>
                <div className="category-card__body">
                  <h2 className="category-card__title">{t(`showcase.categories.${key}.title`)}</h2>
                  <p className="category-card__desc">{t(`showcase.categories.${key}.desc`)}</p>
                </div>
                <ul className="category-card__tags" aria-label={t(`showcase.categories.${key}.title`)}>
                  {components.slice(0, 6).map((name) => (
                    <li key={name} className="category-card__tag">
                      {name}
                    </li>
                  ))}
                  {components.length > 6 ? <li className="category-card__tag">+{components.length - 6}</li> : null}
                </ul>
                <span className="category-card__link">
                  {t('showcase.open')}
                  <ArrowRightIcon aria-hidden="true" />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
