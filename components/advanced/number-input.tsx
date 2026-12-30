'use client'

import { MinusIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { parseAmount } from '@/lib/inputs/format'

const round = (value: number, precision: number) => Number(value.toFixed(precision))

/**
 * 数字输入：± 步进按钮、↑↓ 键步进（Shift 十倍）、失焦时按 min / max / 精度修正。
 * 输入过程中允许中间态（如 "-"、"1."），不打断用户；全角数字与千分位也能识别。
 */
export function NumberInput({
  value,
  onChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  precision = 0,
  prefix,
  suffix,
  id,
  'aria-label': ariaLabel,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  precision?: number
  prefix?: string
  suffix?: string
  id?: string
  'aria-label'?: string
}) {
  const { t } = useI18n()
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (next: number) => round(Math.min(max, Math.max(min, next)), precision)
  const parsed = draft === null ? null : parseAmount(draft, { decimals: precision, allowNegative: true })
  // 步进以「正在输入的数」为起点：输入 20 还没失焦就按 ↑，应得到 21，而不是从旧值加一
  const current = parsed ?? value
  const commit = (next: number) => {
    onChange(clamp(next))
    setDraft(null)
  }
  const stepBy = (delta: number) => commit(current + delta)

  return (
    <InputGroup className="number-input">
      {prefix ? <InputGroupAddon>{prefix}</InputGroupAddon> : null}
      <InputGroupInput
        id={id}
        inputMode={precision > 0 ? 'decimal' : 'numeric'}
        role="spinbutton"
        aria-label={ariaLabel}
        aria-valuenow={current}
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        value={draft ?? value.toFixed(precision)}
        className="number-input__field"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          if (draft === null) return
          if (parsed === null) setDraft(null)
          else commit(parsed)
        }}
        onKeyDown={(event) => {
          // 中文输入法组合期间，回车与方向键属于输入法
          if (event.nativeEvent.isComposing || event.keyCode === 229) return
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            const direction = event.key === 'ArrowUp' ? 1 : -1
            stepBy(direction * step * (event.shiftKey ? 10 : 1))
          } else if (event.key === 'Enter') {
            event.currentTarget.blur()
          }
        }}
      />
      {suffix ? <InputGroupAddon align="inline-end">{suffix}</InputGroupAddon> : null}
      <InputGroupAddon align="inline-end" className="number-input__steppers">
        <InputGroupButton
          size="icon-xs"
          aria-label={t('adv.number.decrease')}
          disabled={current <= min}
          onClick={() => stepBy(-step)}
        >
          <MinusIcon />
        </InputGroupButton>
        <InputGroupButton
          size="icon-xs"
          aria-label={t('adv.number.increase')}
          disabled={current >= max}
          onClick={() => stepBy(step)}
        >
          <PlusIcon />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}
