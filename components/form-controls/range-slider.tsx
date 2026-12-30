'use client'

import { useId } from 'react'

import { Slider } from '@/components/ui/slider'
import type { FormControlProps } from '@/lib/inputs/control'

/**
 * 双滑块区间（价格区间、年龄范围）。
 * 上方显示当前区间文字，读屏器读取该文字；滑块本身不会让两个滑块交叉。
 */
export function RangeSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  format = (n) => String(n),
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: [number, number]
  onChange: (value: [number, number]) => void
  min?: number
  max?: number
  step?: number
  label: string
  format?: (value: number) => string
} & FormControlProps) {
  const id = useId()
  return (
    <div className="range-slider">
      <div className="range-slider__header">
        <span id={id} className="range-slider__label">
          {label}
        </span>
        <output className="range-slider__value tabular" aria-live="polite">
          {format(value[0])} – {format(value[1])}
        </output>
      </div>
      <Slider
        aria-labelledby={id}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        min={min}
        max={max}
        step={step}
        minStepsBetweenValues={1}
        value={value}
        onValueChange={(next) => Array.isArray(next) && next.length === 2 && onChange([next[0] ?? min, next[1] ?? max])}
      />
    </div>
  )
}
