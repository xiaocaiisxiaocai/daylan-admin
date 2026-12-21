import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ShowcaseCategoryView } from '@/components/showcase/showcase-category'
import { getI18n } from '@/lib/i18n/server'
import { isShowcaseCategory, showcaseCategories } from '@/lib/showcase/registry'

type Props = { params: Promise<{ category: string }> }

export function generateStaticParams() {
  return showcaseCategories.map((category) => ({ category }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  if (!isShowcaseCategory(category)) return {}
  const { t } = await getI18n()
  return {
    title: t(`showcase.categories.${category}.title`),
    description: t(`showcase.categories.${category}.desc`),
  }
}

export default async function ComponentCategoryPage({ params }: Props) {
  const { category } = await params
  if (!isShowcaseCategory(category)) notFound()
  return <ShowcaseCategoryView category={category} />
}
