'use client'

import { addDays, addMonths, format, isSameDay } from 'date-fns'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { ClientOnly } from '@/components/common/client-only'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { dayKey, getMonthGrid, groupEventsByDay, type CalendarEvent } from '@/lib/datetime/calendar'
import { cn } from '@/lib/utils'

import { useDateFnsLocale, useWeekStartsOn } from './use-date-locale'

const MAX_CHIPS = 2

type ScheduleCalendarProps = {
  events: CalendarEvent[]
  selected?: Date
  onSelect?: (date: Date) => void
}

/**
 * 日程月视图：每天显示最多 2 条日程，其余折叠为「还有 N 项」，点击某天在下方查看当天全部日程。
 * 键盘：← → 前后一天，↑ ↓ 前后一周，PageUp / PageDown 切换月份，Home / End 回到本周首尾；Tab 只停在当前日期上（roving tabindex）。
 * 手机上日程名放不下，格内只显示彩色圆点，详情在下方列表。
 */
export function ScheduleCalendar(props: ScheduleCalendarProps) {
  return (
    <ClientOnly className="schedule__placeholder">
      <ScheduleMonth {...props} />
    </ClientOnly>
  )
}

function ScheduleMonth({ events, selected, onSelect }: ScheduleCalendarProps) {
  const { t, locale } = useI18n()
  const dateLocale = useDateFnsLocale()
  const weekStartsOn = useWeekStartsOn()
  const [month, setMonth] = useState(() => selected ?? new Date())
  const [focused, setFocused] = useState(() => selected ?? new Date())
  const [today] = useState(() => new Date())
  const shouldFocus = useRef(false)
  const cells = useRef(new Map<string, HTMLButtonElement>())

  const grid = useMemo(() => getMonthGrid(month, weekStartsOn), [month, weekStartsOn])
  const groups = useMemo(() => groupEventsByDay(events), [events])
  const weekdays = grid[0]?.map((cell) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(cell.date)) ?? []
  const title = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(month)
  const current = selected ?? focused
  const dayEvents = groups.get(dayKey(current)) ?? []

  useEffect(() => {
    if (!shouldFocus.current) return
    shouldFocus.current = false
    cells.current.get(dayKey(focused))?.focus()
  }, [focused, month])

  const moveFocus = (next: Date) => {
    shouldFocus.current = true
    setFocused(next)
    if (next.getMonth() !== month.getMonth() || next.getFullYear() !== month.getFullYear()) setMonth(next)
  }

  const onKeyDown = (event: React.KeyboardEvent, date: Date) => {
    const index = (date.getDay() - weekStartsOn + 7) % 7
    const moves: Record<string, Date> = {
      ArrowLeft: addDays(date, -1),
      ArrowRight: addDays(date, 1),
      ArrowUp: addDays(date, -7),
      ArrowDown: addDays(date, 7),
      Home: addDays(date, -index),
      End: addDays(date, 6 - index),
      PageUp: addMonths(date, -1),
      PageDown: addMonths(date, 1),
    }
    const next = moves[event.key]
    if (next) {
      event.preventDefault()
      moveFocus(next)
    }
  }

  return (
    <div className="schedule">
      <header className="schedule__header">
        <h3 className="schedule__title" aria-live="polite">
          {title}
        </h3>
        <div className="schedule__nav">
          <Button variant="outline" size="sm" onClick={() => moveFocus(new Date())}>
            {t('datetime.today')}
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t('datetime.prevMonth')} onClick={() => setMonth((m) => addMonths(m, -1))}>
            <ChevronLeftIcon />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t('datetime.nextMonth')} onClick={() => setMonth((m) => addMonths(m, 1))}>
            <ChevronRightIcon />
          </Button>
        </div>
      </header>

      <div role="grid" aria-label={title} className="schedule__grid">
        <div role="row" className="schedule__weekdays">
          {weekdays.map((name) => (
            <span key={name} role="columnheader" className="schedule__weekday">
              {name}
            </span>
          ))}
        </div>
        {grid.map((week) => (
          <div role="row" key={dayKey(week[0].date)} className="schedule__week">
            {week.map(({ date, inMonth }) => {
              const key = dayKey(date)
              const list = groups.get(key) ?? []
              const isSelected = isSameDay(date, current)
              return (
                <div role="gridcell" key={key} className="schedule__cell" data-outside={!inMonth || undefined}>
                  <button
                    type="button"
                    ref={(element) => {
                      if (element) cells.current.set(key, element)
                      else cells.current.delete(key)
                    }}
                    tabIndex={isSameDay(date, focused) ? 0 : -1}
                    aria-pressed={isSelected}
                    aria-current={isSameDay(date, today) ? 'date' : undefined}
                    aria-label={`${format(date, 'PPPP', { locale: dateLocale })}${list.length ? `，${t('datetime.eventCount', { count: list.length })}` : ''}`}
                    className="schedule__day"
                    data-today={isSameDay(date, today) || undefined}
                    onClick={() => {
                      setFocused(date)
                      onSelect?.(date)
                    }}
                    onFocus={() => setFocused(date)}
                    onKeyDown={(event) => onKeyDown(event, date)}
                  >
                    <span className="schedule__date tabular">{date.getDate()}</span>
                    <span className="schedule__chips" aria-hidden="true">
                      {list.slice(0, MAX_CHIPS).map((item) => (
                        <span key={item.id} className="schedule__chip" data-tone={item.tone ?? 'primary'}>
                          {item.title}
                        </span>
                      ))}
                      {list.length > MAX_CHIPS ? (
                        <span className="schedule__more">{t('datetime.more', { count: list.length - MAX_CHIPS })}</span>
                      ) : null}
                    </span>
                    {list.length ? (
                      <span className="schedule__dots" aria-hidden="true">
                        {list.slice(0, 3).map((item) => (
                          <span key={item.id} className="schedule__dot" data-tone={item.tone ?? 'primary'} />
                        ))}
                      </span>
                    ) : null}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <section className="schedule__detail" aria-live="polite" aria-label={t('datetime.eventsOn', { date: format(current, 'PPP', { locale: dateLocale }) })}>
        <h4 className="schedule__detail-title">{t('datetime.eventsOn', { date: format(current, 'PPP', { locale: dateLocale }) })}</h4>
        {dayEvents.length ? (
          <ul className="schedule__list">
            {dayEvents.map((item) => (
              <li key={item.id} className="schedule__item">
                <span className={cn('schedule__dot')} data-tone={item.tone ?? 'primary'} aria-hidden="true" />
                <time dateTime={item.start.toISOString()} className="schedule__time tabular">
                  {format(item.start, 'HH:mm')}
                </time>
                <span className="schedule__item-title">{item.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="schedule__empty">{t('datetime.noEvents')}</p>
        )}
      </section>
    </div>
  )
}
