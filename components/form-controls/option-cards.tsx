'use client'

import { CheckIcon } from 'lucide-react'
import { useId } from 'react'

import type { FormControlProps } from '@/lib/inputs/control'

export type OptionCard<T extends string> = { value: T; title: string; description?: string; meta?: string; disabled?: boolean }

/**
 * 卡片单选：套餐、部署环境、配送方式这类「选项本身需要说明」的单选场景。
 * 选项文字少、无需说明时用普通 RadioGroup；这里整张卡片都是点击区域。
 * 基于原生单选框，方向键、读屏器、表单提交都按标准行为工作。
 */
export function OptionCards<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  options: OptionCard<T>[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
} & FormControlProps) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={ariaLabel} aria-disabled={disabled || undefined} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="option-cards">
      {options.map((option) => (
        <label key={option.value} className="option-card" data-disabled={disabled || option.disabled || undefined}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            disabled={disabled || option.disabled}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          <span className="option-card__check" aria-hidden="true">
            <CheckIcon />
          </span>
          <span className="option-card__title">{option.title}</span>
          {option.meta ? <span className="option-card__meta tabular">{option.meta}</span> : null}
          {option.description ? <span className="option-card__desc text-wrap-allowed">{option.description}</span> : null}
        </label>
      ))}
    </div>
  )
}
