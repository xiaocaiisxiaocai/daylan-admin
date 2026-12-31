import type { Metadata } from 'next'
import { Suspense } from 'react'

import { AuditView } from '@/components/features/audit/audit-view'
import { AUDIT_MAX_ENTRIES } from '@/lib/audit/schema'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('audit.title'), description: t('audit.description', { max: AUDIT_MAX_ENTRIES }) }
}

export default function AuditPage() {
  return (
    <Suspense>
      <AuditView />
    </Suspense>
  )
}
