/**
 * 甘特图时间轴计算（纯函数）
 * ------------------------------------------------------------------
 * 日期一律用 `yyyy-mm-dd` 字符串表示「日历日」，内部换算为 UTC 天序号做加减。
 * 不用本地 Date 做差：夏令时切换日只有 23 / 25 小时，除以 24 小时会差一天。
 */

export type GanttTask = {
  id: string
  name: string
  /** 开始日 yyyy-mm-dd */
  start: string
  /** 结束日 yyyy-mm-dd，包含当天 */
  end: string
  /** 完成度 0–100 */
  progress?: number
  /** 前置任务 id：前置任务结束后才能开始 */
  dependencies?: string[]
}

const DAY = 86_400_000

export function toDayNumber(date: string): number {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  return Math.round(Date.UTC(year, month - 1, day) / DAY)
}

export function fromDayNumber(day: number): string {
  return new Date(day * DAY).toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  return fromDayNumber(toDayNumber(date) + days)
}

/** 工期（天），首尾两天都算 */
export const taskDays = (task: Pick<GanttTask, 'start' | 'end'>) => toDayNumber(task.end) - toDayNumber(task.start) + 1

/** 0 = 周日 … 6 = 周六；1970-01-01 是周四 */
export const weekdayOf = (day: number) => (((day + 4) % 7) + 7) % 7

export type TimelineRange = { start: number; end: number; days: number }

export function timelineRange(tasks: readonly GanttTask[], padding = 3): TimelineRange {
  if (!tasks.length) return { start: 0, end: 0, days: 1 }
  const start = Math.min(...tasks.map((task) => toDayNumber(task.start))) - padding
  const end = Math.max(...tasks.map((task) => toDayNumber(task.end))) + padding
  return { start, end, days: end - start + 1 }
}

export type HeaderSpan = { start: number; days: number }

/** 把时间轴按月 / 按周（周一为一周第一天）切成连续的表头分段 */
export function headerSpans(range: TimelineRange, unit: 'month' | 'week' | 'day'): HeaderSpan[] {
  const spans: HeaderSpan[] = []
  for (let day = range.start; day <= range.end; day++) {
    const boundary = unit === 'day' || (unit === 'week' ? weekdayOf(day) === 1 : fromDayNumber(day).endsWith('-01'))
    const last = spans.at(-1)
    if (!last || boundary) spans.push({ start: day, days: 1 })
    else last.days++
  }
  return spans
}

export function moveTask<T extends GanttTask>(task: T, days: number): T {
  return days === 0 ? task : { ...task, start: addDays(task.start, days), end: addDays(task.end, days) }
}

/** 调整结束日；工期至少一天 */
export function resizeTask<T extends GanttTask>(task: T, days: number): T {
  const end = Math.max(toDayNumber(task.start), toDayNumber(task.end) + days)
  return { ...task, end: fromDayNumber(end) }
}

/** 违反依赖关系的任务：开始日早于或等于任一前置任务的结束日。返回 任务 id → 冲突的前置任务 */
export function dependencyConflicts(tasks: readonly GanttTask[]): Map<string, GanttTask[]> {
  const byId = new Map(tasks.map((task) => [task.id, task]))
  const conflicts = new Map<string, GanttTask[]>()
  for (const task of tasks) {
    const violated = (task.dependencies ?? [])
      .map((id) => byId.get(id))
      .filter((dep): dep is GanttTask => Boolean(dep) && toDayNumber(task.start) <= toDayNumber((dep as GanttTask).end))
    if (violated.length) conflicts.set(task.id, violated)
  }
  return conflicts
}
