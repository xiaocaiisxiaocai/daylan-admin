import type { Metadata } from 'next'

import { LoginForm } from '@/components/features/auth/login-form'
import { SystemPageBackdrop } from '@/components/layout/system-page-backdrop'
import { safeRedirectTarget } from '@/lib/auth/redirect'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('pages.login.title'), robots: { index: false } }
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { t } = await getI18n()
  const { next } = await searchParams
  const target = safeRedirectTarget(Array.isArray(next) ? next[0] : next)

  return (
    <main className="system-page">
      <SystemPageBackdrop label={t('effects.constellationLabel')} />
      <div className="system-page__card flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">{t('pages.login.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('pages.login.desc')}</p>
        </div>
        <LoginForm next={target} />
      </div>
    </main>
  )
}
