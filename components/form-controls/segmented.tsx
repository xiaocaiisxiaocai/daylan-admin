'use client'

import { useId } from 'react'

import type { FormControlProps } from '@/lib/inputs/control'
import { cn } from '@/lib/utils'

export type SegmentedOption<T extends string> = { value: T; label: string; icon?: React.ReactNode; disabled?: boolean }

/**
 * 分段控制器：2–5 个互斥选项的视图 / 模式切换（列表 / 卡片、日 / 周 / 月）。
 * 基于原生单选框：方向键切换、屏幕阅读器按单选组朗读，且始终有一个选中项。
 * 与 Tabs 的区别：Tabs 切换的是内容面板；Segmented 改变的是同一内容的呈现方式或筛选条件。
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
  block = false,
  className,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
  /** 撑满父容器宽度，选项等分 */
  block?: boolean
  className?: string
} & FormControlProps) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={ariaLabel} aria-disabled={disabled || undefined} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn('segmented', block && 'segmented--block', className)}>
      {options.map((option) => (
        <label key={option.value} className="segmented__item" data-disabled={disabled || option.disabled || undefined}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            disabled={disabled || option.disabled}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          <span className="segmented__label">
            {option.icon}
            {option.label}
          </span>
        </label>
      ))}
    </div>
  )
}
