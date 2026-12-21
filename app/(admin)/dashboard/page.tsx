import type { Metadata } from 'next'

import { DashboardView } from '@/components/features/dashboard/dashboard-view'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('dashboard.title'), description: t('dashboard.description') }
}

export default function DashboardPage() {
  return <DashboardView />
}
