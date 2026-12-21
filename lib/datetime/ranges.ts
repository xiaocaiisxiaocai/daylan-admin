/**
 * 日期区间快捷项（纯函数）
 * 区间的两端都取「当天 00:00」，与 Calendar 选择出来的值一致，因此可以直接用 isSameDay 比较。
 */
import { endOfMonth, isSameDay, startOfDay, startOfMonth, startOfYear, subDays, subMonths } from 'date-fns'

export const RANGE_PRESETS = ['today', 'yesterday', 'last7', 'last30', 'thisMonth', 'lastMonth', 'thisYear'] as const
export type RangePreset = (typeof RANGE_PRESETS)[number]

export type ResolvedRange = { from: Date; to: Date }

export function getPresetRange(preset: RangePreset, now: Date = new Date()): ResolvedRange {
  const today = startOfDay(now)
  switch (preset) {
    case 'today':
      return { from: today, to: today }
    case 'yesterday': {
      const day = subDays(today, 1)
      return { from: day, to: day }
    }
    case 'last7':
      return { from: subDays(today, 6), to: today }
    case 'last30':
      return { from: subDays(today, 29), to: today }
    case 'thisMonth':
      return { from: startOfMonth(today), to: today }
    case 'lastMonth': {
      const last = subMonths(today, 1)
      return { from: startOfMonth(last), to: startOfDay(endOfMonth(last)) }
    }
    case 'thisYear':
      return { from: startOfYear(today), to: today }
  }
}

/** 当前区间恰好等于某个快捷项时返回它（用于高亮），否则返回 null */
export function matchPreset(range: { from?: Date; to?: Date } | undefined, now: Date = new Date()): RangePreset | null {
  if (!range?.from || !range.to) return null
  for (const preset of RANGE_PRESETS) {
    const resolved = getPresetRange(preset, now)
    if (isSameDay(resolved.from, range.from) && isSameDay(resolved.to, range.to)) return preset
  }
  return null
}
