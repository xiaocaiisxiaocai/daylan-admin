'use client'

import { StarIcon } from 'lucide-react'
import { useId, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import type { FormControlProps } from '@/lib/inputs/control'

/**
 * 评分：基于原生单选框组，天然支持方向键切换与表单提交；悬停预览不改变实际值。
 * 再次点击当前星级可清除评分。
 */
export function Rating({
  value,
  onChange,
  max = 5,
  readOnly,
  label,
  name,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: number
  onChange?: (value: number) => void
  max?: number
  readOnly?: boolean
  label?: string
  name?: string
} & FormControlProps) {
  const { t } = useI18n()
  const groupName = useId()
  const [hover, setHover] = useState<number | null>(null)
  const shown = disabled ? value : (hover ?? value)

  if (readOnly) {
    return (
      <span className="rating" data-readonly role="img" aria-label={t('adv.rating.value', { value })}>
        {Array.from({ length: max }, (_, index) => (
          <StarIcon key={index} className="rating__star" data-filled={index < value} aria-hidden="true" />
        ))}
      </span>
    )
  }

  return (
    <div
      role="radiogroup"
      aria-label={label ?? t('adv.rating.label')}
      aria-disabled={disabled || undefined}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="rating"
      onPointerLeave={() => setHover(null)}
    >
      {Array.from({ length: max }, (_, index) => {
        const star = index + 1
        return (
          <label key={star} className="rating__option" onPointerEnter={() => setHover(star)}>
            <input
              type="radio"
              name={name ?? groupName}
              value={star}
              checked={value === star}
              disabled={disabled}
              onChange={() => onChange?.(star)}
              onClick={() => value === star && onChange?.(0)}
              className="sr-only"
              aria-label={t('adv.rating.value', { value: star })}
            />
            <StarIcon className="rating__star" data-filled={star <= shown} aria-hidden="true" />
          </label>
        )
      })}
    </div>
  )
}
