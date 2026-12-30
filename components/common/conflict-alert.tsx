'use client'

import { TriangleAlertIcon } from 'lucide-react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

/** 出现时滚动到可见处：手机上它可能在吸底操作条后面，用户会以为保存没有反应 */
const reveal = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'center' })

/** 保存时发现内容已被其他人修改：由用户决定，不自动覆盖，也不丢弃已填内容。放在保存按钮旁边，保证能看到 */
export function ConflictAlert({ pending, onReload, onOverwrite }: { pending: boolean; onReload: () => void; onOverwrite: () => void }) {
  const { t } = useI18n()
  return (
    <Alert ref={reveal} className="conflict-alert">
      <TriangleAlertIcon />
      <AlertTitle>{t('common.conflictTitle')}</AlertTitle>
      <AlertDescription>
        <p>{t('common.conflictDesc')}</p>
        <div className="conflict-alert__actions">
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={onReload}>
            {t('common.conflictReload')}
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={onOverwrite}>
            {t('common.conflictOverwrite')}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  )
}
