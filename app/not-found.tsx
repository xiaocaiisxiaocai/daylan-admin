import { ArrowLeftIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { Result } from '@/components/advanced/result'
import { SystemPageBackdrop } from '@/components/layout/system-page-backdrop'
import { buttonVariants } from '@/components/ui/button'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('pages.notFound.title') }
}

export default async function NotFound() {
  const { t } = await getI18n()
  return (
    <main className="system-page">
      <SystemPageBackdrop label={t('effects.constellationLabel')} />
      <div className="system-page__card">
        <Result
          status="notFound"
          title={t('adv.result.notFound.title')}
          description={t('pages.notFound.desc')}
          actions={
            <Link href="/dashboard" className={buttonVariants()}>
              <ArrowLeftIcon data-icon="inline-start" />
              {t('pages.notFound.back')}
            </Link>
          }
        />
      </div>
    </main>
  )
}
