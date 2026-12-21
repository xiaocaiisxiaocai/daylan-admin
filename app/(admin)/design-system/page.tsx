import type { Metadata } from 'next'

import { DesignSystemView } from '@/components/features/design-system/design-system-view'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('design.title'), description: t('design.description') }
}

export default function DesignSystemPage() {
  return <DesignSystemView />
}
