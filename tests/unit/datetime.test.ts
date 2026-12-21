import { describe, expect, it } from 'vitest'

import { dayKey, getMonthGrid, getYearGrid, groupEventsByDay } from '@/lib/datetime/calendar'
import { RANGE_PRESETS, getPresetRange, matchPreset } from '@/lib/datetime/ranges'
import {
  combineDateTime,
  compareTime,
  formatDuration,
  formatInTimeZone,
  formatTime,
  getTimeZoneOffsetLabel,
  isValidTimeRange,
  parseTime,
  splitDateTime,
} from '@/lib/datetime/time'

// 固定「现在」为 2026-03-15（周日）14:30，避免依赖真实时间
const NOW = new Date(2026, 2, 15, 14, 30)
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

describe('getPresetRange', () => {
  it('今天 / 昨天', () => {
    expect(ymd(getPresetRange('today', NOW).from)).toBe('2026-03-15')
    expect(ymd(getPresetRange('yesterday', NOW).to)).toBe('2026-03-14')
  })
  it('近 7 天包含今天，共 7 天；近 30 天共 30 天', () => {
    const seven = getPresetRange('last7', NOW)
    expect([ymd(seven.from), ymd(seven.to)]).toEqual(['2026-03-09', '2026-03-15'])
    const thirty = getPresetRange('last30', NOW)
    expect([ymd(thirty.from), ymd(thirty.to)]).toEqual(['2026-02-14', '2026-03-15'])
  })
  it('本月到今天；上月为完整自然月', () => {
    expect([ymd(getPresetRange('thisMonth', NOW).from), ymd(getPresetRange('thisMonth', NOW).to)]).toEqual(['2026-03-01', '2026-03-15'])
    expect([ymd(getPresetRange('lastMonth', NOW).from), ymd(getPresetRange('lastMonth', NOW).to)]).toEqual(['2026-02-01', '2026-02-28'])
  })
  it('1 月的「上月」跨年，平年 2 月为 28 天、闰年为 29 天', () => {
    const jan = new Date(2026, 0, 10)
    expect([ymd(getPresetRange('lastMonth', jan).from), ymd(getPresetRange('lastMonth', jan).to)]).toEqual(['2025-12-01', '2025-12-31'])
    const leapMarch = new Date(2028, 2, 5)
    expect(ymd(getPresetRange('lastMonth', leapMarch).to)).toBe('2028-02-29')
  })
  it('本年从 1 月 1 日开始', () => {
    expect(ymd(getPresetRange('thisYear', NOW).from)).toBe('2026-01-01')
  })
  it('两端都是当天 00:00', () => {
    for (const preset of RANGE_PRESETS) {
      const { from, to } = getPresetRange(preset, NOW)
      expect([from.getHours(), from.getMinutes(), to.getHours(), to.getMinutes()]).toEqual([0, 0, 0, 0])
    }
  })
})

describe('matchPreset', () => {
  it('区间等于快捷项时返回该快捷项，否则 null', () => {
    expect(matchPreset(getPresetRange('last7', NOW), NOW)).toBe('last7')
    expect(matchPreset({ from: new Date(2026, 2, 1), to: new Date(2026, 2, 3) }, NOW)).toBeNull()
    expect(matchPreset({ from: new Date(2026, 2, 1) }, NOW)).toBeNull()
    expect(matchPreset(undefined, NOW)).toBeNull()
  })
})

describe('parseTime / formatTime', () => {
  it('合法值', () => {
    expect(parseTime('09:05')).toEqual({ hours: 9, minutes: 5, seconds: 0 })
    expect(parseTime('23:59:59')).toEqual({ hours: 23, minutes: 59, seconds: 59 })
    expect(formatTime({ hours: 9, minutes: 5, seconds: 7 })).toBe('09:05')
    expect(formatTime({ hours: 9, minutes: 5, seconds: 7 }, true)).toBe('09:05:07')
  })
  it('非法值一律返回 null', () => {
    for (const bad of ['24:00', '12:60', '9:30', '12:3', 'ab:cd', '', null, undefined, '12:30:60']) {
      expect(parseTime(bad as string)).toBeNull()
    }
  })
})

describe('combineDateTime / splitDateTime', () => {
  it('合并后再拆分得到原值', () => {
    const combined = combineDateTime(new Date(2026, 2, 15, 3, 3), '18:45')
    expect([combined.getHours(), combined.getMinutes(), combined.getSeconds()]).toEqual([18, 45, 0])
    expect(ymd(combined)).toBe('2026-03-15')
    const split = splitDateTime(combined)
    expect(split.time).toBe('18:45')
    expect(split.date.getHours()).toBe(0)
  })
  it('时间无效时回到当天 00:00，不修改传入的日期对象', () => {
    const original = new Date(2026, 2, 15, 9, 0)
    const result = combineDateTime(original, 'oops')
    expect([result.getHours(), result.getMinutes()]).toEqual([0, 0])
    expect(original.getHours()).toBe(9)
  })
})

describe('compareTime / isValidTimeRange', () => {
  it('比较大小', () => {
    expect(compareTime('09:00', '18:00')).toBeLessThan(0)
    expect(compareTime('18:00', '09:00')).toBeGreaterThan(0)
    expect(compareTime('09:00', '09:00')).toBe(0)
    expect(compareTime('09:00', null)).toBe(0)
  })
  it('结束必须晚于开始；相同不合法', () => {
    expect(isValidTimeRange('09:00', '18:00')).toBe(true)
    expect(isValidTimeRange('18:00', '09:00')).toBe(false)
    expect(isValidTimeRange('09:00', '09:00')).toBe(false)
    expect(isValidTimeRange(null, '09:00')).toBe(false)
  })
  it('允许跨夜时，结束可以早于开始，但仍不能相同', () => {
    expect(isValidTimeRange('22:00', '06:00', true)).toBe(true)
    expect(isValidTimeRange('22:00', '22:00', true)).toBe(false)
  })
})

describe('formatDuration', () => {
  it('HH:MM:SS', () => {
    expect(formatDuration(0)).toBe('00:00:00')
    expect(formatDuration(61_000)).toBe('00:01:01')
    expect(formatDuration(3_661_000)).toBe('01:01:01')
    expect(formatDuration(-5)).toBe('00:00:00')
  })
  it('秒表精度：MM:SS.cc，超过一小时才显示小时', () => {
    expect(formatDuration(65_430, { centiseconds: true })).toBe('01:05.43')
    expect(formatDuration(3_725_990, { centiseconds: true })).toBe('01:02:05.99')
  })
})

describe('formatInTimeZone', () => {
  it('同一时刻在不同时区显示不同时间，与运行环境时区无关', () => {
    const instant = new Date('2026-03-15T12:00:00Z')
    expect(formatInTimeZone(instant, 'UTC')).toBe('12:00:00')
    expect(formatInTimeZone(instant, 'Asia/Shanghai')).toBe('20:00:00')
    expect(formatInTimeZone(instant, 'Asia/Tokyo')).toBe('21:00:00')
  })
})

describe('getTimeZoneOffsetLabel', () => {
  it('东八区、西五区（冬令时）、UTC', () => {
    const winter = new Date('2026-01-15T12:00:00Z')
    expect(getTimeZoneOffsetLabel(winter, 'Asia/Shanghai')).toBe('GMT+8')
    expect(getTimeZoneOffsetLabel(winter, 'America/New_York')).toBe('GMT-5')
    expect(getTimeZoneOffsetLabel(winter, 'UTC')).toBe('GMT')
  })
  it('夏令时期间偏移随之变化', () => {
    const summer = new Date('2026-07-15T12:00:00Z')
    expect(getTimeZoneOffsetLabel(summer, 'America/New_York')).toBe('GMT-4')
    expect(getTimeZoneOffsetLabel(summer, 'Europe/London')).toBe('GMT+1')
  })
})

describe('getMonthGrid', () => {
  it('始终 6 行 × 7 列；周一为一周起点', () => {
    const grid = getMonthGrid(new Date(2026, 2, 1), 1)
    expect(grid).toHaveLength(6)
    expect(grid.every((row) => row.length === 7)).toBe(true)
    // 2026-03-01 是周日，周一起点时第一格是 2026-02-23
    expect(ymd(grid[0][0].date)).toBe('2026-02-23')
    expect(grid[0][0].inMonth).toBe(false)
    expect(grid[0][6].inMonth).toBe(true)
  })
  it('周日为起点时，3 月 1 日（周日）就是第一格', () => {
    expect(ymd(getMonthGrid(new Date(2026, 2, 1), 0)[0][0].date)).toBe('2026-03-01')
  })
  it('覆盖整个月份且没有重复日期', () => {
    const cells = getMonthGrid(new Date(2026, 1, 1), 1).flat()
    expect(new Set(cells.map((c) => dayKey(c.date))).size).toBe(42)
    expect(cells.filter((c) => c.inMonth)).toHaveLength(28)
  })
})

describe('groupEventsByDay', () => {
  it('按本地日历日分组，组内按时间排序', () => {
    const events = [
      { id: 'b', title: 'B', start: new Date(2026, 2, 15, 15, 0) },
      { id: 'a', title: 'A', start: new Date(2026, 2, 15, 9, 0) },
      { id: 'c', title: 'C', start: new Date(2026, 2, 16, 8, 0) },
    ]
    const groups = groupEventsByDay(events)
    expect(groups.get('2026-03-15')?.map((e) => e.id)).toEqual(['a', 'b'])
    expect(groups.get('2026-03-16')?.map((e) => e.id)).toEqual(['c'])
    expect(groups.get('2026-03-17')).toBeUndefined()
  })
  it('23:59 与次日 00:00 分属不同的天', () => {
    const groups = groupEventsByDay([
      { id: 'late', title: '', start: new Date(2026, 2, 15, 23, 59) },
      { id: 'early', title: '', start: new Date(2026, 2, 16, 0, 0) },
    ])
    expect(groups.get('2026-03-15')).toHaveLength(1)
    expect(groups.get('2026-03-16')).toHaveLength(1)
  })
})

describe('getYearGrid', () => {
  it('12 格，以十年区间为中心', () => {
    expect(getYearGrid(2026)).toEqual([2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030])
    expect(getYearGrid(2030)).toEqual([2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038, 2039, 2040])
  })
})
