'use client'

import { useId } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Textarea } from '@/components/ui/textarea'
import { joinIds, type FormControlProps } from '@/lib/inputs/control'
import { countChars, truncateChars } from '@/lib/inputs/format'
import { cn } from '@/lib/utils'

/**
 * 带字数统计的文本域。字数按「看到的字符」计算（emoji 算 1 个），
 * 粘贴超长内容时按字符安全截断，不会把表情切成乱码。接近上限（≥ 90%）时计数变色，
 * 并通过 aria-live 提示剩余字数，普通输入过程中不会逐字播报。
 */
export function CountedTextarea({
  value,
  onChange,
  maxChars,
  label,
  placeholder,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: string
  onChange: (value: string) => void
  maxChars: number
  label: string
  placeholder?: string
  id?: string
} & FormControlProps) {
  const { t } = useI18n()
  const hintId = useId()
  const count = countChars(value)
  const remaining = maxChars - count
  const near = count >= maxChars * 0.9

  return (
    <div className="counted-textarea">
      <Textarea
        id={id}
        aria-label={id ? undefined : label}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={joinIds(describedBy, hintId)}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(truncateChars(event.target.value, maxChars))}
      />
      <div id={hintId} className="counted-textarea__footer">
        <span className={cn('counted-textarea__count tabular', near && 'counted-textarea__count--near')} data-limit={remaining <= 0 || undefined}>
          {count} / {maxChars}
        </span>
        <span className="sr-only" aria-live="polite">
          {near ? t('extras.counted.remaining', { count: Math.max(0, remaining) }) : ''}
        </span>
      </div>
    </div>
  )
}
