'use client'

import { addDays, startOfDay } from 'date-fns'
import { useMemo, useState } from 'react'
import type { DateRange } from 'react-day-picker'

import { Countdown } from '@/components/advanced/widgets'
import { DatePicker, DateRangePicker } from '@/components/common/date-picker'
import { DateTimePicker } from '@/components/datetime/date-time-picker'
import { LiveClock, RelativeTime, useNow } from '@/components/datetime/live-clock'
import { MonthPicker, YearPicker } from '@/components/datetime/month-year-picker'
import { ScheduleCalendar } from '@/components/datetime/schedule-calendar'
import { CountdownTimer, Stopwatch } from '@/components/datetime/stopwatch'
import { TimePicker } from '@/components/datetime/time-picker'
import { TimeRangePicker, type TimeRangeValue } from '@/components/datetime/time-range-picker'
import { useI18n } from '@/components/providers/preferences-provider'
import { Label } from '@/components/ui/label'
import type { CalendarEvent } from '@/lib/datetime/calendar'

import { DemoBlock, DemoGrid } from './demo-block'

const TONES = ['primary', 'success', 'warning', 'danger', 'primary', 'success', 'primary', 'warning'] as const
// [距今天的天数, 小时, 分钟]
const SLOTS: [number, number, number][] = [
  [-6, 10, 0],
  [-3, 14, 30],
  [-1, 9, 0],
  [0, 10, 0],
  [0, 15, 30],
  [0, 17, 0],
  [2, 11, 0],
  [5, 16, 0],
]

export function DatetimeDemos() {
  const { t, messages } = useI18n()
  const [date, setDate] = useState<Date | undefined>()
  const [futureDate, setFutureDate] = useState<Date | undefined>()
  const [range, setRange] = useState<DateRange | undefined>()
  const [dateTime, setDateTime] = useState<Date | undefined>()
  const [time, setTime] = useState<string | null>('09:30')
  const [hours, setHours] = useState<TimeRangeValue>({ start: '09:00', end: '18:00' })
  const [night, setNight] = useState<TimeRangeValue>({ start: '22:00', end: '07:00' })
  const [month, setMonth] = useState<Date | undefined>()
  const [year, setYear] = useState<number | undefined>()
  const [selected, setSelected] = useState<Date | undefined>()
  const [target] = useState(() => Date.now() + 3 * 86_400_000 + 5 * 3_600_000)
  // 演示用的相对时间戳依赖「现在」，服务端与浏览器的「现在」不同；挂载前不渲染，避免 hydration 不一致
  const now = useNow(60_000)
  const recent = now === null ? [] : [now - 20_000, now - 7 * 60_000, now - 3 * 3_600_000, now - 26 * 3_600_000, now - 9 * 86_400_000]

  const events = useMemo<CalendarEvent[]>(() => {
    const today = startOfDay(new Date())
    return messages.datetime.sampleEvents.map((title, index) => {
      const [offset, hour, minute] = SLOTS[index % SLOTS.length] ?? [0, 9, 0]
      const start = addDays(today, offset)
      start.setHours(hour, minute, 0, 0)
      return { id: `e${index}`, title, start, tone: TONES[index % TONES.length] }
    })
  }, [messages.datetime.sampleEvents])

  return (
    <div className="showcase-stack">
      <DemoGrid>
        <DemoBlock title="DatePicker" layout="stack" code="<DatePicker value onChange disabled={{ before: today }} />">
          <Label htmlFor="dt-date">{t('datetime.demo.anyDate')}</Label>
          <DatePicker id="dt-date" value={date} onChange={setDate} />
          <Label htmlFor="dt-future">{t('datetime.demo.futureOnly')}</Label>
          <DatePicker id="dt-future" value={futureDate} onChange={setFutureDate} disabled={{ before: startOfDay(new Date()) }} />
        </DemoBlock>

        <DemoBlock title="DateRangePicker" layout="stack" code="<DateRangePicker presets value onChange />">
          <Label htmlFor="dt-range">{t('datetime.demo.reportRange')}</Label>
          <DateRangePicker id="dt-range" presets value={range} onChange={setRange} />
          <p className="demo__hint">{t('datetime.demo.presetHint')}</p>
        </DemoBlock>

        <DemoBlock title="DateTimePicker" layout="stack" code="<DateTimePicker value onChange minuteStep={5} />">
          <Label htmlFor="dt-datetime">{t('datetime.demo.publishAt')}</Label>
          <DateTimePicker id="dt-datetime" value={dateTime} onChange={setDateTime} />
          <p className="demo__hint tabular">{dateTime ? dateTime.toISOString() : t('datetime.demo.isoHint')}</p>
        </DemoBlock>

        <DemoBlock title="TimePicker" layout="stack" code="<TimePicker value onChange minuteStep={5} />">
          <Label htmlFor="dt-time">{t('datetime.demo.remindAt')}</Label>
          <TimePicker id="dt-time" value={time} onChange={setTime} />
        </DemoBlock>

        <DemoBlock title="TimeRangePicker" layout="stack" code="<TimeRangePicker value onChange allowOvernight />">
          <Label htmlFor="dt-hours">{t('datetime.demo.businessHours')}</Label>
          <TimeRangePicker id="dt-hours" value={hours} onChange={setHours} />
          <Label htmlFor="dt-night">{t('datetime.demo.quietHours')}</Label>
          <TimeRangePicker id="dt-night" value={night} onChange={setNight} allowOvernight />
        </DemoBlock>

        <DemoBlock title="MonthPicker / YearPicker" layout="stack" code="<MonthPicker value onChange />">
          <Label htmlFor="dt-month">{t('datetime.demo.billingMonth')}</Label>
          <MonthPicker id="dt-month" value={month} onChange={setMonth} max={new Date()} />
          <Label htmlFor="dt-year">{t('datetime.demo.fiscalYear')}</Label>
          <YearPicker id="dt-year" value={year} onChange={setYear} />
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="ScheduleCalendar" layout="full" wide code="<ScheduleCalendar events selected onSelect />">
        <ScheduleCalendar events={events} selected={selected} onSelect={setSelected} />
      </DemoBlock>

      <DemoGrid>
        <DemoBlock title="LiveClock" layout="center" code="<LiveClock defaultZone='Asia/Shanghai' />">
          <LiveClock />
        </DemoBlock>

        <DemoBlock title="RelativeTime" layout="stack" code="<RelativeTime value={date} />">
          <ul className="demo__plain-list">
            {recent.map((value) => (
              <li key={value}>
                <RelativeTime value={value} />
              </li>
            ))}
          </ul>
        </DemoBlock>

        <DemoBlock title="Stopwatch" layout="center" code="<Stopwatch />">
          <Stopwatch />
        </DemoBlock>

        <DemoBlock title="CountdownTimer" layout="center" code="<CountdownTimer onFinish />">
          <CountdownTimer />
        </DemoBlock>

        <DemoBlock title="Countdown" layout="stack" code="<Countdown target={date} />">
          <span className="demo__hint">{t('adv.countdown.title')}</span>
          <Countdown target={target} />
        </DemoBlock>
      </DemoGrid>
    </div>
  )
}
