import { ArrowLeftIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import { Result } from '@/components/advanced/result'
import { buttonVariants } from '@/components/ui/button'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('adv.result.forbidden.title') }
}

/** 已登录但角色没有权限时显示（见 proxy.ts 与 requirePageRole） */
export default async function ForbiddenPage() {
  const { t } = await getI18n()
  return (
    <div className="page">
      <Result
        status="forbidden"
        title={t('adv.result.forbidden.title')}
        description={t('adv.result.forbidden.desc')}
        actions={
          <Link href="/dashboard" className={buttonVariants()}>
            <ArrowLeftIcon data-icon="inline-start" />
            {t('pages.error.back')}
          </Link>
        }
      />
    </div>
  )
}
