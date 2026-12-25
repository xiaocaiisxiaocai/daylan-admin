import type { Metadata } from 'next'

import { SettingsView } from '@/components/features/settings/settings-view'
import { requirePageRole } from '@/lib/auth/page'
import { getI18n } from '@/lib/i18n/server'
import { getSettings } from '@/lib/settings/store'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('settings.title'), description: t('settings.description') }
}

export default async function SettingsPage() {
  // 本页直接读取数据，必须自己校验权限，不能只依赖布局
  await requirePageRole('settings:view')
  return <SettingsView initial={getSettings()} />
}
