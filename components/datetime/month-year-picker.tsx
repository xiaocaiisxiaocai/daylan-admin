'use client'

import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useControlOpen } from '@/hooks/use-control-open'
import { getYearGrid } from '@/lib/datetime/calendar'
import type { FormControlProps } from '@/lib/inputs/control'

/** 月份选择（账期、报表月）。值为该月 1 日 00:00 的本地时间；min / max 之外的月份不可选 */
export function MonthPicker({
  value,
  onChange,
  min,
  max,
  placeholder,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value?: Date
  onChange: (date: Date) => void
  min?: Date
  max?: Date
  placeholder?: string
  id?: string
} & FormControlProps) {
  const { t, locale } = useI18n()
  const [open, setOpen] = useControlOpen(Boolean(disabled))
  const [year, setYear] = useState(() => (value ?? new Date()).getFullYear())

  const monthNames = useMemo(
    () => Array.from({ length: 12 }, (_, month) => new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(2026, month, 1))),
    [locale],
  )
  const label = value ? new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(value) : (placeholder ?? t('datetime.pickMonth'))

  const outOfRange = (month: number) => {
    const start = new Date(year, month, 1)
    const end = new Date(year, month + 1, 0, 23, 59, 59)
    return Boolean((min && end < min) || (max && start > max))
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setYear((value ?? new Date()).getFullYear())
      }}
    >
      <PopoverTrigger render={<Button id={id} variant="outline" disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="date-picker__trigger" data-empty={!value} />}>
        <CalendarDaysIcon data-icon="inline-start" />
        {label}
      </PopoverTrigger>
      <PopoverContent align="start" className="grid-picker">
        <header className="grid-picker__header">
          <Button variant="ghost" size="icon-sm" aria-label={t('datetime.prevYear')} onClick={() => setYear((y) => y - 1)}>
            <ChevronLeftIcon />
          </Button>
          <span className="grid-picker__title tabular" aria-live="polite">
            {year}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label={t('datetime.nextYear')} onClick={() => setYear((y) => y + 1)}>
            <ChevronRightIcon />
          </Button>
        </header>
        <div className="grid-picker__grid" role="group" aria-label={String(year)}>
          {monthNames.map((name, month) => {
            const selected = value?.getFullYear() === year && value.getMonth() === month
            return (
              <Button
                key={month}
                variant={selected ? 'default' : 'ghost'}
                size="sm"
                aria-pressed={selected}
                disabled={outOfRange(month)}
                className="grid-picker__cell"
                onClick={() => {
                  onChange(new Date(year, month, 1))
                  setOpen(false)
                }}
              >
                {name}
              </Button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** 年份选择：十年为一页，左右切换 */
export function YearPicker({
  value,
  onChange,
  min,
  max,
  placeholder,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value?: number
  onChange: (year: number) => void
  min?: number
  max?: number
  placeholder?: string
  id?: string
} & FormControlProps) {
  const { t } = useI18n()
  const [open, setOpen] = useControlOpen(Boolean(disabled))
  const [anchor, setAnchor] = useState(() => value ?? new Date().getFullYear())
  const years = getYearGrid(anchor)
  const first = years[0] ?? anchor
  const last = years.at(-1) ?? anchor

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setAnchor(value ?? new Date().getFullYear())
      }}
    >
      <PopoverTrigger render={<Button id={id} variant="outline" disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="date-picker__trigger" data-empty={!value} />}>
        <CalendarDaysIcon data-icon="inline-start" />
        <span className="tabular">{value ?? placeholder ?? t('datetime.pickYear')}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="grid-picker">
        <header className="grid-picker__header">
          <Button variant="ghost" size="icon-sm" aria-label={t('datetime.prevDecade')} onClick={() => setAnchor((y) => y - 10)}>
            <ChevronLeftIcon />
          </Button>
          <span className="grid-picker__title tabular" aria-live="polite">
            {first} – {last}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label={t('datetime.nextDecade')} onClick={() => setAnchor((y) => y + 10)}>
            <ChevronRightIcon />
          </Button>
        </header>
        <div className="grid-picker__grid" role="group" aria-label={`${first} – ${last}`}>
          {years.map((year) => {
            const selected = value === year
            return (
              <Button
                key={year}
                variant={selected ? 'default' : 'ghost'}
                size="sm"
                aria-pressed={selected}
                disabled={(min !== undefined && year < min) || (max !== undefined && year > max)}
                className="grid-picker__cell tabular"
                onClick={() => {
                  onChange(year)
                  setOpen(false)
                }}
              >
                {year}
              </Button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
