'use client'

import { CircleAlertIcon, CircleCheckIcon, FileIcon, RotateCwIcon, XIcon } from 'lucide-react'
import { useRef } from 'react'

import { FileDropzone, type FileDropzoneProps } from '@/components/common/file-dropzone'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { UploadQueueHandle } from '@/hooks/use-upload-queue'
import { errorMessageKey } from '@/lib/error-message'
import { formatFileSize } from '@/lib/format'
import type { Translate } from '@/lib/i18n'
import { toastError } from '@/lib/toast'
import type { UploadItem } from '@/lib/upload/queue'

type UploadQueueProps = {
  /** useUploadQueue() 的返回值 */
  queue: UploadQueueHandle
  /** 列表里最多几个文件（含失败和已取消的，移除后可以再加） */
  maxFiles?: number
} & Omit<FileDropzoneProps, 'multiple'>

const isPending = ({ status }: UploadItem<unknown>) => status === 'queued' || status === 'uploading'

function statusText(item: UploadItem<unknown>, t: Translate) {
  if (item.status === 'failed') return t(errorMessageKey(item.error))
  if (item.status !== 'uploading') return t(`upload.${item.status}`)
  // 文件已发完但服务端还没回应，继续显示 100% 会让人以为已经完成
  return item.progress < 1 ? `${Math.floor(item.progress * 100)}%` : t('upload.processing')
}

/** 选完就上传的文件队列：显示每个文件的进度，可取消、重试。状态由 useUploadQueue 管理 */
export function UploadQueue({ queue, maxFiles, disabled, ...zone }: UploadQueueProps) {
  const { t, locale } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const { items } = queue
  const done = items.filter(({ status }) => status === 'done').length
  const failed = items.filter(({ status }) => status === 'failed').length
  const canRetryAll = items.filter(({ status, retryable }) => status === 'failed' && retryable).length > 1
  const summary = items.length
    ? t('upload.summary', { done, total: items.length }) + (failed ? t('upload.summaryFailed', { count: failed }) : '')
    : ''

  function addFiles(files: File[]) {
    const usable = files.filter((file) => {
      if (file.size === 0) toastError(t('upload.empty', { name: file.name }))
      return file.size > 0
    })
    const { duplicates, overflow } = queue.add(usable, maxFiles)
    if (duplicates) toastError(t('upload.duplicate', { count: duplicates }))
    if (overflow) toastError(t('upload.overflow', { max: maxFiles ?? 0, count: overflow }))
  }

  /** 被点击的按钮会消失，先把焦点移到相邻的文件，键盘用户才不会回到页面开头 */
  function focusStop(index: number) {
    const stops = listRef.current?.querySelectorAll<HTMLElement>('.upload-queue__stop')
    const target = stops?.[index] ?? inputRef.current
    target?.focus()
  }

  return (
    <div className="upload-queue">
      <FileDropzone {...zone} multiple={maxFiles !== 1} disabled={disabled} inputRef={inputRef} onFiles={addFiles} />
      {/* 只播报完成与失败的数量；逐个百分比会让读屏器说个不停 */}
      <span className="sr-only" role="status">
        {summary}
      </span>
      {items.length ? (
        <>
          <div className="upload-queue__bar">
            <span className="upload-queue__summary" aria-hidden="true">
              {summary}
            </span>
            {canRetryAll ? (
              <Button
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => {
                  focusStop(0)
                  queue.retryFailed()
                }}
              >
                <RotateCwIcon data-icon="inline-start" />
                {t('upload.retryFailed')}
              </Button>
            ) : null}
          </div>
          <ul ref={listRef} className="upload-queue__list">
            {items.map((item, index) => {
              const { id, file, status } = item
              const pending = isPending(item)
              const Icon = status === 'done' ? CircleCheckIcon : status === 'failed' ? CircleAlertIcon : FileIcon
              return (
                <li key={id} className="upload-queue__item" data-status={status}>
                  <Icon className="upload-queue__icon" aria-hidden="true" />
                  <div className="upload-queue__body">
                    <span className="upload-queue__name" title={file.name}>
                      {file.name}
                    </span>
                    <span className="upload-queue__meta">
                      <span className="upload-queue__size">{formatFileSize(file.size, locale)}</span>
                      <span className="upload-queue__status text-wrap-allowed">{statusText(item, t)}</span>
                    </span>
                    {status === 'uploading' ? (
                      <Progress value={Math.floor(item.progress * 100)} aria-label={t('upload.progress', { name: file.name })} />
                    ) : null}
                  </div>
                  {status === 'canceled' || (status === 'failed' && item.retryable) ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={disabled}
                      aria-label={t('upload.retry', { name: file.name })}
                      onClick={() => {
                        focusStop(index)
                        queue.retry(id)
                      }}
                    >
                      <RotateCwIcon />
                    </Button>
                  ) : null}
                  {/* 取消与移除是同一个按钮：取消后焦点留在原处，再按一次即可移除 */}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="upload-queue__stop"
                    disabled={disabled}
                    aria-label={t(pending ? 'upload.cancel' : 'upload.remove', { name: file.name })}
                    onClick={() => {
                      if (pending) return queue.cancel(id)
                      focusStop(index + 1 < items.length ? index + 1 : index - 1)
                      queue.remove(id)
                    }}
                  >
                    <XIcon />
                  </Button>
                </li>
              )
            })}
          </ul>
        </>
      ) : null}
    </div>
  )
}
