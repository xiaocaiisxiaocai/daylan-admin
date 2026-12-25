import { describe, expect, it } from 'vitest'

import { addDays, dependencyConflicts, headerSpans, moveTask, resizeTask, taskDays, timelineRange, toDayNumber, weekdayOf } from '@/lib/gantt/timeline'

const task = (id: string, start: string, end: string, dependencies?: string[]) => ({ id, name: id, start, end, dependencies })

describe('甘特图时间轴', () => {
  it('按日历日加减，跨月、跨年、闰日都正确', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(taskDays({ start: '2026-10-01', end: '2026-10-01' })).toBe(1)
  })
  it('星期计算与原生 Date 一致，1970 年之前也正确', () => {
    for (const date of ['1969-12-28', '1970-01-01', '2026-12-24', '2028-02-29']) {
      expect(weekdayOf(toDayNumber(date)), date).toBe(new Date(`${date}T00:00:00Z`).getUTCDay())
    }
  })
  it('表头分段首尾相接，总天数等于时间轴长度', () => {
    const range = timelineRange([task('a', '2026-10-28', '2026-11-10')], 2)
    for (const unit of ['month', 'week', 'day'] as const) {
      const spans = headerSpans(range, unit)
      expect(spans.reduce((sum, span) => sum + span.days, 0)).toBe(range.days)
      expect(spans[0]?.start).toBe(range.start)
    }
    expect(headerSpans(range, 'month')).toHaveLength(2)
  })
  it('空任务列表不会得到无穷大的范围', () => {
    expect(timelineRange([])).toEqual({ start: 0, end: 0, days: 1 })
  })
  it('移动保持工期；缩短时至少保留一天', () => {
    const source = task('a', '2026-10-01', '2026-10-05')
    expect(moveTask(source, 3)).toMatchObject({ start: '2026-10-04', end: '2026-10-08' })
    expect(resizeTask(source, -99)).toMatchObject({ start: '2026-10-01', end: '2026-10-01' })
  })
  it('依赖冲突：同一天衔接也算冲突，未知依赖忽略', () => {
    const conflicts = dependencyConflicts([
      task('a', '2026-10-01', '2026-10-05'),
      task('b', '2026-10-05', '2026-10-06', ['a']),
      task('c', '2026-10-06', '2026-10-07', ['a', 'ghost']),
    ])
    expect([...conflicts.keys()]).toEqual(['b'])
  })
})
