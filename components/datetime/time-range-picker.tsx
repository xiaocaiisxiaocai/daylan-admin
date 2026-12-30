'use client'

import { ClockIcon } from 'lucide-react'
import { useId } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useControlOpen } from '@/hooks/use-control-open'
import { isValidTimeRange } from '@/lib/datetime/time'
import type { FormControlProps } from '@/lib/inputs/control'

import { TimeColumns } from './time-columns'

export type TimeRangeValue = { start: string | null; end: string | null }

/**
 * 时间范围（营业时间、值班时段、免打扰时段）。
 * 默认要求结束晚于开始；allowOvernight 允许跨夜（22:00 – 06:00）。
 * 不合法时在面板内给出提示，并禁用「确定」，避免把无效区间提交出去。
 */
export function TimeRangePicker({
  value,
  onChange,
  allowOvernight = false,
  minuteStep = 15,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: TimeRangeValue
  onChange: (value: TimeRangeValue) => void
  allowOvernight?: boolean
  minuteStep?: number
  id?: string
} & FormControlProps) {
  const { t } = useI18n()
  const errorId = useId()
  const [open, setOpen] = useControlOpen(Boolean(disabled))
  const complete = Boolean(value.start && value.end)
  const valid = isValidTimeRange(value.start, value.end, allowOvernight)
  const showError = complete && !valid

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button id={id} variant="outline" disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="time-picker__trigger time-picker__trigger--range" />}>
        <ClockIcon data-icon="inline-start" />
        <span className="tabular" data-placeholder={!complete || undefined}>
          {complete ? `${value.start} – ${value.end}` : t('datetime.pickTimeRange')}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="time-picker time-range">
        <div className="time-range__body">
          <section aria-label={t('datetime.start')} className="time-range__section">
            <h3 className="time-range__title">{t('datetime.start')}</h3>
            <TimeColumns value={value.start} minuteStep={minuteStep} onChange={(start) => onChange({ ...value, start })} />
          </section>
          <section aria-label={t('datetime.end')} className="time-range__section">
            <h3 className="time-range__title">{t('datetime.end')}</h3>
            <TimeColumns value={value.end} minuteStep={minuteStep} onChange={(end) => onChange({ ...value, end })} />
          </section>
        </div>
        {showError ? (
          <p id={errorId} role="alert" className="time-range__error">
            {t(allowOvernight ? 'datetime.rangeSame' : 'datetime.rangeInvalid')}
          </p>
        ) : null}
        <footer className="time-picker__footer">
          <Button variant="ghost" size="sm" onClick={() => onChange({ start: null, end: null })}>
            {t('datetime.clear')}
          </Button>
          <Button size="sm" disabled={!valid} aria-describedby={showError ? errorId : undefined} onClick={() => setOpen(false)}>
            {t('adv.time.confirm')}
          </Button>
        </footer>
      </PopoverContent>
    </Popover>
  )
}
