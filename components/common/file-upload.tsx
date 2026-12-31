'use client'

import { FileIcon, XIcon } from 'lucide-react'

import { FileDropzone, type FileDropzoneProps } from '@/components/common/file-dropzone'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { formatFileSize } from '@/lib/format'

type FileUploadProps = {
  value: File[]
  onChange: (files: File[]) => void
} & FileDropzoneProps

/** 选择文件并列出，随表单一起提交；需要选完就上传、显示进度时用 UploadQueue */
export function FileUpload({ value, onChange, multiple = true, disabled, ...zone }: FileUploadProps) {
  const { t, locale } = useI18n()

  return (
    <div className="file-upload">
      <FileDropzone {...zone} multiple={multiple} disabled={disabled} onFiles={(files) => onChange(multiple ? [...value, ...files] : files)} />
      {value.length ? (
        <ul className="file-upload__list">
          {value.map((file, index) => (
            <li key={`${file.name}-${index}`} className="file-upload__item">
              <FileIcon className="file-upload__file-icon" aria-hidden="true" />
              <span className="file-upload__name">{file.name}</span>
              <span className="file-upload__size">{formatFileSize(file.size, locale)}</span>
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
