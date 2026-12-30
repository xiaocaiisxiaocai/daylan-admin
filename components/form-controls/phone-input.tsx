'use client'

import { useId, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { joinIds, type FormControlProps } from '@/lib/inputs/control'
import { PHONE_COUNTRIES, digitsOnly, formatPhone, isCompletePhone, type PhoneCountry } from '@/lib/inputs/format'

/**
 * 手机号输入：区号选择 + 按地区分组显示（138 0013 8000）。
 * value 是干净的纯数字串（不含区号、空格），提交时直接使用；粘贴带空格、横线、全角数字的号码也能识别。
 * 校验在失焦后才提示，避免用户刚输入第一位就被报错。
 */
export function PhoneInput({
  value,
  onChange,
  countryId,
  onCountryChange,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: string
  onChange: (digits: string) => void
  countryId: PhoneCountry['id']
  onCountryChange: (id: PhoneCountry['id']) => void
  id?: string
} & FormControlProps) {
  const { t } = useI18n()
  const errorId = useId()
  const [touched, setTouched] = useState(false)
  const country = PHONE_COUNTRIES.find((item) => item.id === countryId) ?? PHONE_COUNTRIES[0]
  if (!country) return null
  const incomplete = touched && value.length > 0 && !isCompletePhone(country, value)

  return (
    <div className="phone-input">
      <div className="phone-input__row">
        <Select
          value={country.id}
          disabled={disabled}
          onValueChange={(next) => {
            if (!next) return
            onCountryChange(next as PhoneCountry['id'])
            onChange('')
            setTouched(false)
          }}
          items={PHONE_COUNTRIES.map((item) => ({ value: item.id, label: `${item.code} ${t(`extras.phone.countries.${item.id}`)}` }))}
        >
          <SelectTrigger className="phone-input__country" aria-label={t('extras.phone.country')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {PHONE_COUNTRIES.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.code} {t(`extras.phone.countries.${item.id}`)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={formatPhone(country, value)}
          disabled={disabled}
          aria-invalid={invalid || incomplete || undefined}
          aria-describedby={joinIds(describedBy, incomplete && errorId)}
          onChange={(event) => onChange(digitsOnly(event.target.value).slice(0, country.pattern.reduce((a, b) => a + b, 0)))}
          onBlur={() => setTouched(true)}
          className="tabular"
        />
      </div>
      {incomplete ? (
        <p id={errorId} role="alert" className="phone-input__error">
          {t('extras.phone.invalid')}
        </p>
      ) : null}
    </div>
  )
}
