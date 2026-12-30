'use client'

import { CalendarIcon } from 'lucide-react'
import { useState } from 'react'
import type { DateRange, Matcher } from 'react-day-picker'

import { useDateFnsLocale } from '@/components/datetime/use-date-locale'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useControlOpen } from '@/hooks/use-control-open'
import { useIsMobile } from '@/hooks/use-mobile'
import { RANGE_PRESETS, getPresetRange, matchPreset } from '@/lib/datetime/ranges'
import { formatDate } from '@/lib/format'
import type { FormControlProps } from '@/lib/inputs/control'

export function DatePicker({
  value,
  onChange,
  placeholder,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value?: Date
  onChange: (date: Date | undefined) => void
  placeholder?: string
  id?: string
  /** true 表示整体禁用；也可以传不可选的日期，例如 { before: new Date() } 表示不能选过去的日期 */
  disabled?: Matcher | Matcher[]
} & Omit<FormControlProps, 'disabled'>) {
  const { t, locale } = useI18n()
  const calendarLocale = useDateFnsLocale()
  const locked = disabled === true
  const [open, setOpen] = useControlOpen(locked)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button id={id} variant="outline" disabled={locked} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="date-picker__trigger" data-empty={!value} />}
      >
        <CalendarIcon data-icon="inline-start" />
        {value ? formatDate(value, locale) : (placeholder ?? t('common.pickDate'))}
      </PopoverTrigger>
      <PopoverContent className="date-picker__content" align="start">
        <Calendar
          mode="single"
          selected={value}
          locale={calendarLocale}
          disabled={disabled}
          defaultMonth={value}
          onSelect={(date) => {
            onChange(date)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

/**
 * 日期区间选择。presets 开启后左侧出现「今天 / 近 7 天 / 近 30 天 / 本月 / 上月 / 本年」快捷项，
 * 报表筛选里最常用；手机上快捷项横向排列在日历上方，且只显示一个月。
 */
export function DateRangePicker({
  value,
  onChange,
  placeholder,
  id,
  presets = false,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value?: DateRange
  onChange: (range: DateRange | undefined) => void
  placeholder?: string
  id?: string
  presets?: boolean
  /** true 表示整体禁用；也可以传不可选的日期 */
  disabled?: Matcher | Matcher[]
} & Omit<FormControlProps, 'disabled'>) {
  const { t, locale } = useI18n()
  const calendarLocale = useDateFnsLocale()
  const isMobile = useIsMobile()
  const locked = disabled === true
  const [open, setOpen] = useControlOpen(locked)
  const [month, setMonth] = useState<Date | undefined>(value?.from)
  const active = matchPreset(value)

  const label = value?.from
    ? value.to
      ? `${formatDate(value.from, locale)} – ${formatDate(value.to, locale)}`
      : formatDate(value.from, locale)
    : (placeholder ?? t('common.pickRange'))

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button id={id} variant="outline" disabled={locked} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="date-picker__trigger" data-empty={!value?.from} />}
      >
        <CalendarIcon data-icon="inline-start" />
        {label}
      </PopoverTrigger>
      <PopoverContent className="date-picker__content date-range" align="start">
        {presets ? (
          <ul className="date-range__presets" aria-label={t('datetime.presets.label')}>
            {RANGE_PRESETS.map((preset) => (
              <li key={preset}>
                <Button
                  variant={active === preset ? 'secondary' : 'ghost'}
                  size="sm"
                  aria-pressed={active === preset}
                  className="date-range__preset"
                  onClick={() => {
                    const range = getPresetRange(preset)
                    onChange(range)
                    setMonth(range.from)
                    setOpen(false)
                  }}
                >
                  {t(`datetime.presets.${preset}`)}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <Calendar
          mode="range"
          numberOfMonths={isMobile ? 1 : 2}
          selected={value}
          onSelect={onChange}
          month={month}
          onMonthChange={setMonth}
          disabled={disabled}
          locale={calendarLocale}
        />
      </PopoverContent>
    </Popover>
  )
}
