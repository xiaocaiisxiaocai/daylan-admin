'use client'

import { CalendarClockIcon } from 'lucide-react'
import type { Matcher } from 'react-day-picker'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useControlOpen } from '@/hooks/use-control-open'
import { combineDateTime, splitDateTime } from '@/lib/datetime/time'
import { formatDate } from '@/lib/format'
import type { FormControlProps } from '@/lib/inputs/control'

import { TimeColumns } from './time-columns'
import { useDateFnsLocale, useWeekStartsOn } from './use-date-locale'

/**
 * 日期时间选择：左侧日历选日，右侧滚动列选时分。
 * 先选日期再选时间时保留已选的另一部分；还没选过时间时默认 00:00。
 * 值是本地时间的 Date；提交给接口时请转为 ISO 字符串（toISOString）。
 */
export function DateTimePicker({
  value,
  onChange,
  placeholder,
  id,
  minuteStep = 5,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value?: Date
  onChange: (date: Date | undefined) => void
  placeholder?: string
  id?: string
  minuteStep?: number
  /** true 表示整体禁用；也可以传不可选的日期 */
  disabled?: Matcher | Matcher[]
} & Omit<FormControlProps, 'disabled'>) {
  const { t, locale } = useI18n()
  const calendarLocale = useDateFnsLocale()
  const weekStartsOn = useWeekStartsOn()
  const locked = disabled === true
  const [open, setOpen] = useControlOpen(locked)
  const time = value ? splitDateTime(value).time : null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button id={id} variant="outline" disabled={locked} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="date-picker__trigger date-picker__trigger--wide" data-empty={!value} />}
      >
        <CalendarClockIcon data-icon="inline-start" />
        <span className="tabular">{value ? `${formatDate(value, locale)} ${time}` : (placeholder ?? t('datetime.pickDateTime'))}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="datetime-panel">
        <div className="datetime-panel__body">
          <Calendar
            mode="single"
            selected={value}
            defaultMonth={value}
            locale={calendarLocale}
            weekStartsOn={weekStartsOn}
            disabled={disabled}
            onSelect={(date) => date && onChange(combineDateTime(date, time ?? '00:00'))}
          />
          <TimeColumns
            value={time}
            minuteStep={minuteStep}
            onChange={(next) => onChange(combineDateTime(value ?? new Date(), next))}
          />
        </div>
        <footer className="time-picker__footer">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const now = new Date()
              now.setMinutes(Math.floor(now.getMinutes() / minuteStep) * minuteStep, 0, 0)
              onChange(now)
            }}
          >
            {t('adv.time.now')}
          </Button>
          <Button size="sm" disabled={!value} onClick={() => setOpen(false)}>
            {t('adv.time.confirm')}
          </Button>
        </footer>
      </PopoverContent>
    </Popover>
  )
}
