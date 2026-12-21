import type { Metadata } from 'next'

import { ShowcaseOverview } from '@/components/showcase/showcase-overview'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('showcase.overviewTitle'), description: t('showcase.overviewDesc') }
}

export default function ComponentsPage() {
  return <ShowcaseOverview />
}
