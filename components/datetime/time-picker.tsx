'use client'

import { ClockIcon } from 'lucide-react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useControlOpen } from '@/hooks/use-control-open'
import { formatTime } from '@/lib/datetime/time'
import type { FormControlProps } from '@/lib/inputs/control'

import { TimeColumns } from './time-columns'

/** 时间选择（HH:mm）：时 / 分两列滚动选择，分钟步长可配置 */
export function TimePicker({
  value,
  onChange,
  minuteStep = 5,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: string | null
  onChange: (value: string) => void
  minuteStep?: number
  id?: string
} & FormControlProps) {
  const { t } = useI18n()
  const [open, setOpen] = useControlOpen(Boolean(disabled))

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button id={id} variant="outline" disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="time-picker__trigger" />}>
        <ClockIcon data-icon="inline-start" />
        <span className="tabular" data-placeholder={!value || undefined}>
          {value ?? t('adv.time.placeholder')}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="time-picker">
        <TimeColumns value={value} onChange={onChange} minuteStep={minuteStep} />
        <footer className="time-picker__footer">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const now = new Date()
              onChange(formatTime({ hours: now.getHours(), minutes: Math.floor(now.getMinutes() / minuteStep) * minuteStep, seconds: 0 }))
            }}
          >
            {t('adv.time.now')}
          </Button>
          <Button size="sm" onClick={() => setOpen(false)}>
            {t('adv.time.confirm')}
          </Button>
        </footer>
      </PopoverContent>
    </Popover>
  )
}
