'use client'

import { UploadCloudIcon } from 'lucide-react'
import { useId, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { formatFileSize } from '@/lib/format'
import { describeAccept, matchesAccept } from '@/lib/inputs/accept'
import { joinIds, type FormControlProps } from '@/lib/inputs/control'
import { toastError } from '@/lib/toast'

export type FileDropzoneProps = {
  accept?: string
  maxSize?: number
  multiple?: boolean
} & FormControlProps

/** 拖拽 / 点击选择文件的区域。只交出类型与大小都符合的文件，不符合的提示原因 */
export function FileDropzone({
  onFiles,
  inputRef,
  accept = 'image/png,image/jpeg,application/pdf',
  maxSize = 10 * 1024 * 1024,
  multiple = true,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: FileDropzoneProps & {
  /** 至少有一个文件符合时才调用 */
  onFiles: (files: File[]) => void
  inputRef?: React.Ref<HTMLInputElement>
}) {
  const { t, locale, messages } = useI18n()
  const inputId = useId()
  const hintId = useId()
  const [dragging, setDragging] = useState(false)
  // 提示文字由 accept 与 maxSize 生成，不能写死，否则调用方改了限制界面仍在说旧规则
  const types = describeAccept(accept, messages.showcase.demo.uploadGroups)
  const hint = [
    types.length ? t('showcase.demo.uploadTypes', { types: types.join(locale === 'zh-CN' ? '、' : ', ') }) : null,
    Number.isFinite(maxSize) ? t('showcase.demo.uploadMaxSize', { size: formatFileSize(maxSize, locale) }) : null,
  ].filter(Boolean)

  function addFiles(list: FileList | null) {
    if (!list) return
    const accepted: File[] = []
    for (const file of Array.from(list)) {
      // 原生 accept 只约束选择框，拖拽进来的文件要自己检查
      if (!matchesAccept(file, accept)) {
        toastError(t('showcase.demo.uploadWrongType', { name: file.name }))
        continue
      }
      if (file.size > maxSize) {
        toastError(t('showcase.demo.uploadTooLarge', { name: file.name, size: formatFileSize(maxSize, locale) }))
        continue
      }
      accepted.push(file)
    }
    // 单选模式下可能一次拖进来多个
    if (accepted.length) onFiles(multiple ? accepted : accepted.slice(0, 1))
  }

  return (
    <label
      htmlFor={inputId}
      className="file-upload__zone"
      data-dragging={dragging && !disabled}
      data-disabled={disabled || undefined}
      // 禁用时也要拦下默认行为，否则浏览器会离开当前页去打开拖进来的文件
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(!disabled)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        if (!disabled) addFiles(event.dataTransfer.files)
      }}
    >
      <UploadCloudIcon className="file-upload__icon" aria-hidden="true" />
      <span className="file-upload__title">{t('showcase.demo.upload')}</span>
      {hint.length ? <span id={hintId} className="file-upload__hint">{hint.join(locale === 'zh-CN' ? '，' : ', ')}</span> : null}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        className="sr-only"
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={joinIds(describedBy, hint.length > 0 && hintId)}
        accept={accept}
        multiple={multiple}
        onChange={(event) => {
          addFiles(event.target.files)
          event.target.value = ''
        }}
      />
    </label>
  )
}
