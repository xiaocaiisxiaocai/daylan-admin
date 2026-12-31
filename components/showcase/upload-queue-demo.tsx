'use client'

import { useId, useState } from 'react'

import { UploadQueue } from '@/components/common/upload-queue'
import { useI18n } from '@/components/providers/preferences-provider'
import { useUnsavedChanges } from '@/components/providers/unsaved-changes'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useUploadQueue } from '@/hooks/use-upload-queue'
import { UPLOAD_ACCEPT, UPLOAD_MAX_SIZE, type UploadResult } from '@/lib/upload/file-type'
import type { UploadFn } from '@/lib/upload/queue'
import { createFileUploader } from '@/lib/upload/transport'

import { DemoBlock } from './demo-block'

const send = createFileUploader<UploadResult>('/api/demo/upload')

/** 本机上传几乎瞬间完成，看不到进度也来不及取消，因此先走一段模拟进度再真正上传 */
const sendSlowly: UploadFn<UploadResult> = async (file, options) => {
  for (let step = 1; step <= 20; step++) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    options.signal.throwIfAborted()
    options.onProgress(step / 21)
  }
  return send(file, { signal: options.signal, onProgress: () => {} })
}

const failOffline: UploadFn<UploadResult> = async () => {
  throw new TypeError('Simulated network error')
}

export function UploadQueueDemo() {
  const { t } = useI18n()
  const id = useId()
  const [slow, setSlow] = useState(true)
  const [offline, setOffline] = useState(false)
  const queue = useUploadQueue(offline ? failOffline : slow ? sendSlowly : send, { concurrency: 2 })
  useUnsavedChanges(queue.pending)

  return (
    <DemoBlock title="UploadQueue" code="<UploadQueue queue={useUploadQueue(createFileUploader('/api/files'))} maxFiles={8} />" layout="stack">
      <div className="control-states__toolbar">
        <div className="control-states__switch">
          <Switch id={`${id}-slow`} checked={slow} onCheckedChange={setSlow} />
          <Label htmlFor={`${id}-slow`}>{t('upload.demo.slow')}</Label>
        </div>
        <div className="control-states__switch">
          <Switch id={`${id}-offline`} checked={offline} onCheckedChange={setOffline} />
          <Label htmlFor={`${id}-offline`}>{t('upload.demo.offline')}</Label>
        </div>
      </div>
      <UploadQueue queue={queue} accept={UPLOAD_ACCEPT} maxSize={UPLOAD_MAX_SIZE} maxFiles={8} />
    </DemoBlock>
  )
}
