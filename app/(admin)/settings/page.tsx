import type { Metadata } from 'next'

import { SettingsView } from '@/components/features/settings/settings-view'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('settings.title'), description: t('settings.description') }
}

export default function SettingsPage() {
  return <SettingsView />
}
