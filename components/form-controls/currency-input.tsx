'use client'

import { useId, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { joinIds, type FormControlProps } from '@/lib/inputs/control'
import { formatAmount, parseAmount } from '@/lib/inputs/format'

/**
 * 金额输入：输入过程中保留用户键入的原样文本，失焦后格式化为千分位并补齐小数位。
 * 聚焦时全选便于直接替换，输入过程不重排文本，光标不会跳动；粘贴「¥1,234.5」「１２３４」等也能解析。
 * 超出 min / max 时在输入框下提示，并保留用户输入，不替用户悄悄改值。
 */
export function CurrencyInput({
  value,
  onChange,
  symbol = '¥',
  decimals = 2,
  min = 0,
  max,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: number | null
  onChange: (value: number | null) => void
  symbol?: string
  decimals?: number
  min?: number
  max?: number
  id?: string
} & FormControlProps) {
  const { t, locale } = useI18n()
  const errorId = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const outOfRange = value !== null && ((min !== undefined && value < min) || (max !== undefined && value > max))
  // 聚焦时被禁用的输入框不会触发 blur，要在这里结束编辑，否则恢复后仍停在旧文本
  if (disabled && draft !== null) setDraft(null)
  const text = draft ?? (value === null ? '' : formatAmount(value, locale, decimals))

  return (
    <div className="currency-input">
      <InputGroup>
        <InputGroupAddon>{symbol}</InputGroupAddon>
        <InputGroupInput
          id={id}
          inputMode="decimal"
          value={text}
          disabled={disabled}
          aria-invalid={invalid || outOfRange || undefined}
          aria-describedby={joinIds(describedBy, outOfRange && errorId)}
          className="tabular"
          // 聚焦时文本保持不变（解析时可识别千分位），不重写输入框内容，光标位置才不会被打乱
          onFocus={(event) => {
            setDraft(text)
            event.currentTarget.select()
          }}
          onChange={(event) => {
            setDraft(event.target.value)
            const parsed = parseAmount(event.target.value, { decimals })
            // 输入过程中的中间态（空串、"12."）不当作错误，也不清空已有值
            if (parsed !== null || event.target.value.trim() === '') onChange(parsed)
          }}
          onBlur={() => setDraft(null)}
        />
      </InputGroup>
      {outOfRange ? (
        <p id={errorId} role="alert" className="currency-input__error">
          {t('extras.currency.range', {
            min: formatAmount(min, locale, decimals),
            max: max === undefined ? '∞' : formatAmount(max, locale, decimals),
          })}
        </p>
      ) : null}
    </div>
  )
}
