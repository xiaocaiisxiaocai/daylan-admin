/**
 * 图表辅助计算（纯函数）
 */
import { addDays, format, startOfWeek } from 'date-fns'

/** 迷你趋势图的折线路径；坐标系为 width × height，y 轴向下，数值越大越靠上 */
export function sparklinePath(values: number[], width: number, height: number, padding = 2): string {
  if (!values.length) return ''
  const min = Math.min(...values)
  const max = Math.max(...values)
  const innerW = width - padding * 2
  const innerH = height - padding * 2
  const x = (index: number) => (values.length === 1 ? width / 2 : padding + (index / (values.length - 1)) * innerW)
  // 所有值相同（平线）时画在中线，避免除零
  const y = (value: number) => (max === min ? height / 2 : padding + (1 - (value - min) / (max - min)) * innerH)
  return values.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(2)},${y(value).toFixed(2)}`).join(' ')
}

export type Trend = 'up' | 'down' | 'flat'

/** 以首尾两点判断总体走势 */
export function getTrend(values: number[]): Trend {
  if (values.length < 2) return 'flat'
  const delta = (values.at(-1) ?? 0) - (values[0] ?? 0)
  return delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'
}

export type FunnelStage = {
  value: number
  /** 相对第一阶段的宽度比例（0–1），用于画条形 */
  widthRatio: number
  /** 相对上一阶段的转化率；第一阶段为 null */
  conversion: number | null
}

export function funnelStages(values: number[]): FunnelStage[] {
  const first = values[0] ?? 0
  return values.map((value, index) => {
    const previous = values[index - 1]
    return {
      value,
      widthRatio: first > 0 ? Math.min(1, Math.max(0, value / first)) : 0,
      conversion: index === 0 ? null : previous && previous > 0 ? value / previous : 0,
    }
  })
}

/** 热力图分档：0 表示无数据；其余按占最大值的比例平均分为 levels 档（至少为 1） */
export function heatmapLevel(value: number, max: number, levels = 4): number {
  if (value <= 0 || max <= 0) return 0
  return Math.min(levels, Math.max(1, Math.ceil((value / max) * levels)))
}

export type HeatmapCell = { date: Date; key: string; value: number; level: number; future: boolean }

/**
 * 构建热力日历：按「周」分列，每列 7 天，最后一列包含 endDate 所在的周。
 * data 的键为本地日期 yyyy-MM-dd；endDate 之后的格子标记为 future，不参与着色。
 */
export function buildHeatmap(
  data: Record<string, number>,
  endDate: Date,
  weeks: number,
  weekStartsOn: 0 | 1 = 1,
  levels = 4,
): { columns: HeatmapCell[][]; max: number; total: number } {
  const lastWeekStart = startOfWeek(endDate, { weekStartsOn })
  const firstWeekStart = addDays(lastWeekStart, -(weeks - 1) * 7)
  const endKey = format(endDate, 'yyyy-MM-dd')
  const visible: number[] = []
  const cells = Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = addDays(firstWeekStart, week * 7 + day)
      const key = format(date, 'yyyy-MM-dd')
      const future = key > endKey
      const value = future ? 0 : (data[key] ?? 0)
      if (!future) visible.push(value)
      return { date, key, value, future }
    }),
  )
  const max = Math.max(0, ...visible)
  return {
    columns: cells.map((column) => column.map((cell) => ({ ...cell, level: cell.future ? 0 : heatmapLevel(cell.value, max, levels) }))),
    max,
    total: visible.reduce((sum, value) => sum + value, 0),
  }
}

/** 环形进度：用 stroke-dasharray / dashoffset 画弧；percent 被限制在 0–100 */
export function ringProgress(radius: number, percent: number) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0))
  const circumference = 2 * Math.PI * radius
  return { circumference, dashOffset: circumference * (1 - clamped / 100), percent: clamped }
}

export type GaugeTone = 'success' | 'warning' | 'danger'

/** 使用率类指标：越低越好。默认 <60 正常、<85 警告、否则危险 */
export function gaugeTone(value: number, thresholds: { warning: number; danger: number } = { warning: 60, danger: 85 }): GaugeTone {
  if (value >= thresholds.danger) return 'danger'
  if (value >= thresholds.warning) return 'warning'
  return 'success'
}
