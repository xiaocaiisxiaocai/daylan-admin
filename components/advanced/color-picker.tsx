'use client'

import { CheckIcon } from 'lucide-react'
import { useId, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useControlOpen } from '@/hooks/use-control-open'
import type { FormControlProps } from '@/lib/inputs/control'

const HEX = /^#[0-9a-f]{6}$/i

export const DEFAULT_SWATCHES = ['#1f5c99', '#0f766e', '#2f7d4f', '#b45309', '#b91c1c', '#7c3aed', '#be185d', '#334155']

/**
 * 取色器：预设色板 + 系统原生取色（移动端调起系统面板）+ 十六进制输入。
 * 输入不合法时不提交，并在输入框下给出格式提示。
 */
export function ColorPicker({
  value,
  onChange,
  swatches = DEFAULT_SWATCHES,
  label,
  disabled,
  'aria-invalid': externalInvalid,
  'aria-describedby': describedBy,
}: {
  value: string
  onChange: (value: string) => void
  swatches?: string[]
  label?: string
} & FormControlProps) {
  const { t } = useI18n()
  const id = useId()
  const [open, setOpen] = useControlOpen(Boolean(disabled))
  const [draft, setDraft] = useState(value)
  const invalid = !HEX.test(draft)

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setDraft(value)
      }}
    >
      <PopoverTrigger render={<Button variant="outline" disabled={disabled} aria-invalid={externalInvalid || undefined} aria-describedby={describedBy} className="color-picker__trigger" />}>
        <span className="color-picker__swatch" style={{ '--swatch': value } as React.CSSProperties} aria-hidden="true" />
        <span className="color-picker__value">{value.toUpperCase()}</span>
        <span className="sr-only">{label ?? t('adv.color.label')}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="color-picker">
        <p className="color-picker__heading">{t('adv.color.presets')}</p>
        <div className="color-picker__grid" role="radiogroup" aria-label={t('adv.color.presets')}>
          {swatches.map((swatch) => {
            const active = swatch.toLowerCase() === value.toLowerCase()
            return (
              <button
                key={swatch}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={swatch.toUpperCase()}
                className="color-picker__option"
                style={{ '--swatch': swatch } as React.CSSProperties}
                onClick={() => {
                  onChange(swatch)
                  setDraft(swatch)
                }}
              >
                {active ? <CheckIcon aria-hidden="true" /> : null}
              </button>
            )
          })}
        </div>
        <div className="color-picker__custom">
          <Label htmlFor={`${id}-native`} className="color-picker__native-label">
            <input
              id={`${id}-native`}
              type="color"
              value={HEX.test(draft) ? draft : value}
              onChange={(event) => {
                setDraft(event.target.value)
                onChange(event.target.value)
              }}
              className="color-picker__native"
            />
            {t('adv.color.custom')}
          </Label>
          <div className="color-picker__hex">
            <Input
              aria-label={t('adv.color.hex')}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined}
              value={draft}
              maxLength={7}
              onChange={(event) => {
                const next = event.target.value.startsWith('#') ? event.target.value : `#${event.target.value}`
                setDraft(next)
                if (HEX.test(next)) onChange(next.toLowerCase())
              }}
              className="color-picker__input"
            />
            {invalid ? (
              <p id={`${id}-error`} className="color-picker__error">
                {t('adv.color.invalid')}
              </p>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
