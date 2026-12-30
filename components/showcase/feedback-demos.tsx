'use client'

import { FeedbackExtraDemos } from './extra-demos'
import { useState } from 'react'
import { toast } from 'sonner'
import { CircleAlertIcon, FolderOpenIcon, InfoIcon, PlusIcon } from 'lucide-react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { toastError } from '@/lib/toast'

import { DemoBlock, DemoGrid } from './demo-block'

export function FeedbackDemos() {
  const { t } = useI18n()
  const [progress, setProgress] = useState(64)

  const runPromiseToast = () => {
    toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
      loading: t('showcase.demo.toastPending'),
      success: t('showcase.demo.toastSaved'),
      error: t('showcase.demo.toastFailed'),
    })
  }

  return (
    <div className="showcase-stack">
    <DemoGrid>
      <DemoBlock title="Alert" code={'<Alert variant="destructive">...</Alert>'} layout="stack" wide>
        <Alert>
          <InfoIcon />
          <AlertTitle>{t('showcase.demo.alertInfoTitle')}</AlertTitle>
          <AlertDescription>{t('showcase.demo.alertInfoDesc')}</AlertDescription>
        </Alert>
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{t('showcase.demo.alertErrorTitle')}</AlertTitle>
          <AlertDescription>{t('showcase.demo.alertErrorDesc')}</AlertDescription>
        </Alert>
      </DemoBlock>

      <DemoBlock title="Toast (sonner)" code="toast.success('Saved')">
        <Button variant="outline" onClick={() => toast(t('showcase.demo.toastDefault'))}>
          {t('showcase.demo.toastDefault')}
        </Button>
        <Button variant="outline" onClick={() => toast.success(t('showcase.demo.toastSaved'))}>
          {t('showcase.demo.toastSuccess')}
        </Button>
        <Button variant="outline" onClick={() => toastError(t('showcase.demo.toastFailed'))}>
          {t('showcase.demo.toastError')}
        </Button>
        <Button variant="outline" onClick={runPromiseToast}>
          {t('showcase.demo.toastPromise')}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast(t('showcase.demo.toastDeleted'), {
              action: { label: t('common.undo'), onClick: () => toast.success(t('common.undo')) },
            })
          }
        >
          {t('showcase.demo.toastAction')}
        </Button>
      </DemoBlock>

      <DemoBlock title="Progress" code="<Progress value={64} />" layout="stack">
        <Progress value={progress}>
          <ProgressLabel>{t('showcase.demo.uploading')}</ProgressLabel>
          <ProgressValue />
        </Progress>
        <div className="demo__inline">
          <Button size="sm" variant="outline" onClick={() => setProgress((p) => Math.max(0, p - 10))}>
            -10
          </Button>
          <Button size="sm" variant="outline" onClick={() => setProgress((p) => Math.min(100, p + 10))}>
            +10
          </Button>
        </div>
      </DemoBlock>

      <DemoBlock title="Spinner" code="<Spinner />">
        <Spinner />
        <Button disabled>
          <Spinner data-icon="inline-start" />
          {t('showcase.demo.loading')}
        </Button>
        <Button variant="outline" disabled>
          <Spinner data-icon="inline-start" />
          {t('common.loading')}
        </Button>
      </DemoBlock>

      <DemoBlock title="Skeleton" code={'<Skeleton className="h-4 w-48" />'} layout="stack">
        <div className="demo__skeleton-row">
          <Skeleton className="demo__skeleton-avatar" />
          <div className="demo__skeleton-lines">
            <Skeleton className="demo__skeleton-line" />
            <Skeleton className="demo__skeleton-line demo__skeleton-line--short" />
          </div>
        </div>
        <Skeleton className="demo__skeleton-block" />
      </DemoBlock>

      <DemoBlock title="Empty" code="<Empty><EmptyHeader />...</Empty>" layout="full">
        <Empty className="demo__empty">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderOpenIcon />
            </EmptyMedia>
            <EmptyTitle>{t('showcase.demo.emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('showcase.demo.emptyDesc')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm">
              <PlusIcon data-icon="inline-start" />
              {t('showcase.demo.emptyAction')}
            </Button>
          </EmptyContent>
        </Empty>
      </DemoBlock>
    </DemoGrid>
    <FeedbackExtraDemos />
    </div>
  )
}
