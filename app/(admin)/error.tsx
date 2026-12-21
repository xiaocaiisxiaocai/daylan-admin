'use client'

import { ArrowLeftIcon, RotateCwIcon } from 'lucide-react'
import Link from 'next/link'
import { useEffect } from 'react'

import { Result } from '@/components/advanced/result'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button, buttonVariants } from '@/components/ui/button'

/** 页面级错误边界：保留侧边栏与顶栏，只替换内容区，用户可原地重试 */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n()

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="page">
      <Result
        status="serverError"
        title={t('pages.error.title')}
        description={t('pages.error.desc')}
        actions={
          <>
            <Button onClick={reset}>
              <RotateCwIcon data-icon="inline-start" />
              {t('pages.error.retry')}
            </Button>
            <Link href="/dashboard" className={buttonVariants({ variant: 'outline' })}>
              <ArrowLeftIcon data-icon="inline-start" />
              {t('pages.error.back')}
            </Link>
          </>
        }
      >
        {error.digest ? <code className="system-page__digest">{error.digest}</code> : null}
      </Result>
    </div>
  )
}
