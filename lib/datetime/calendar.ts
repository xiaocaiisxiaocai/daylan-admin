/**
 * 月视图日历网格与事件分组（纯函数）
 */
import { addDays, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'

export type CalendarEvent = {
  id: string
  title: string
  /** 开始时间，按本地日历日归入某一天 */
  start: Date
  tone?: 'primary' | 'success' | 'warning' | 'danger'
}

export type CalendarCell = { date: Date; inMonth: boolean }

/** 始终返回 6 行 × 7 列，月份切换时日历高度不会跳动 */
export function getMonthGrid(month: Date, weekStartsOn: 0 | 1 = 1): CalendarCell[][] {
  const first = startOfWeek(startOfMonth(month), { weekStartsOn })
  return Array.from({ length: 6 }, (_, row) =>
    Array.from({ length: 7 }, (_, col) => {
      const date = addDays(first, row * 7 + col)
      return { date, inMonth: isSameMonth(date, month) }
    }),
  )
}

export const dayKey = (date: Date) => format(date, 'yyyy-MM-dd')

/** 按本地日历日分组，组内按开始时间升序 */
export function groupEventsByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const groups = new Map<string, CalendarEvent[]>()
  for (const event of [...events].sort((a, b) => a.start.getTime() - b.start.getTime())) {
    const key = dayKey(event.start)
    groups.set(key, [...(groups.get(key) ?? []), event])
  }
  return groups
}

/** 年份选择器的十年区间：2026 → 2020 – 2031（前后各多出若干年，凑满 12 格） */
export function getYearGrid(year: number): number[] {
  const start = Math.floor(year / 10) * 10 - 1
  return Array.from({ length: 12 }, (_, i) => start + i)
}
