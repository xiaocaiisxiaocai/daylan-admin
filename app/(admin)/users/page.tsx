import type { Metadata } from 'next'
import { Suspense } from 'react'

import { UsersView } from '@/components/features/users/users-view'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('users.title'), description: t('users.description') }
}

export default function UsersPage() {
  return (
    <Suspense>
      <UsersView />
    </Suspense>
  )
}
