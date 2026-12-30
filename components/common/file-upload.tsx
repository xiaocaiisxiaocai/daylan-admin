'use client'

import { FileIcon, UploadCloudIcon, XIcon } from 'lucide-react'
import { useId, useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'
import { describeAccept, matchesAccept } from '@/lib/inputs/accept'
import { joinIds, type FormControlProps } from '@/lib/inputs/control'
import { toastError } from '@/lib/toast'

type FileUploadProps = {
  value: File[]
  onChange: (files: File[]) => void
  accept?: string
  maxSize?: number
  multiple?: boolean
} & FormControlProps

function formatSize(bytes: number, locale: Parameters<typeof formatNumber>[1]) {
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, locale, { maximumFractionDigits: 1 })} KB`
  return `${formatNumber(bytes / 1024 / 1024, locale, { maximumFractionDigits: 1 })} MB`
}

/** 拖拽 / 点击上传区。只负责选择与校验文件，实际上传交给调用方（如 Vercel Blob）。 */
export function FileUpload({
  value,
  onChange,
  accept = 'image/png,image/jpeg,application/pdf',
  maxSize = 10 * 1024 * 1024,
  multiple = true,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: FileUploadProps) {
  const { t, locale, messages } = useI18n()
  const inputId = useId()
  const hintId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  // 提示文字由 accept 与 maxSize 生成，不能写死，否则调用方改了限制界面仍在说旧规则
  const types = describeAccept(accept, messages.showcase.demo.uploadGroups)
  const hint = [
    types.length ? t('showcase.demo.uploadTypes', { types: types.join(locale === 'zh-CN' ? '、' : ', ') }) : null,
    Number.isFinite(maxSize) ? t('showcase.demo.uploadMaxSize', { size: formatSize(maxSize, locale) }) : null,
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
        toastError(t('showcase.demo.uploadTooLarge', { name: file.name, size: formatSize(maxSize, locale) }))
        continue
      }
      accepted.push(file)
    }
    // 全部被拒绝时保留原有选择，否则单选模式下拖错文件会清掉已选的
    if (!accepted.length) return
    onChange(multiple ? [...value, ...accepted] : accepted.slice(0, 1))
  }

  return (
    <div className="file-upload">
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

      {value.length ? (
        <ul className="file-upload__list">
          {value.map((file, index) => (
            <li key={`${file.name}-${index}`} className="file-upload__item">
              <FileIcon className="file-upload__file-icon" aria-hidden="true" />
              <span className="file-upload__name">{file.name}</span>
              <span className="file-upload__size">{formatSize(file.size, locale)}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={disabled}
                aria-label={`${t('showcase.demo.uploadRemove')} ${file.name}`}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
