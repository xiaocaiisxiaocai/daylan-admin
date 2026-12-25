/**
 * Cron 表达式解析与求值（纯函数）
 * ------------------------------------------------------------------
 * 标准 5 段：分 时 日 月 周。支持 `*`、`,`、`-`、`/`，月份与星期可用英文缩写（JAN、MON），星期 0 与 7 都是周日。
 * 不支持秒、年与 Quartz 扩展（L、W、#、?）：不同调度器的含义不一致，与其猜测不如明确报错。
 */

export const CRON_FIELDS = ['minute', 'hour', 'dayOfMonth', 'month', 'dayOfWeek'] as const
export type CronField = (typeof CRON_FIELDS)[number]

export type CronErrorCode = 'fieldCount' | 'syntax' | 'range' | 'step'
export type CronError = { field?: CronField; code: CronErrorCode }

export type CronSchedule = Record<CronField, ReadonlySet<number>> & {
  /** 「日」与「周」同时受限时按「任一满足」触发，这是 crontab 的标准行为 */
  dayOfMonthRestricted: boolean
  dayOfWeekRestricted: boolean
}

export type CronResult = { ok: true; schedule: CronSchedule } | { ok: false; error: CronError }

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

const SPEC: Record<CronField, { min: number; max: number; names?: string[]; offset?: number }> = {
  minute: { min: 0, max: 59 },
  hour: { min: 0, max: 23 },
  dayOfMonth: { min: 1, max: 31 },
  month: { min: 1, max: 12, names: MONTHS, offset: 1 },
  dayOfWeek: { min: 0, max: 7, names: DAYS, offset: 0 },
}

function parseValue(raw: string, field: CronField): number | CronErrorCode {
  const { min, max, names, offset = 0 } = SPEC[field]
  const named = names?.indexOf(raw.toUpperCase()) ?? -1
  if (named !== -1) return named + offset
  if (!/^\d{1,2}$/.test(raw)) return 'syntax'
  const value = Number(raw)
  return value >= min && value <= max ? value : 'range'
}

function parseField(raw: string, field: CronField): Set<number> | CronErrorCode {
  const { min, max } = SPEC[field]
  const values = new Set<number>()
  for (const part of raw.split(',')) {
    const [range, stepText, ...rest] = part.split('/')
    if (!range || rest.length) return 'syntax'
    let step = 1
    if (stepText !== undefined) {
      if (!/^\d{1,2}$/.test(stepText)) return 'syntax'
      step = Number(stepText)
      if (step < 1 || step > max) return 'step'
    }
    let from: number
    let to: number
    if (range === '*') {
      from = min
      // 星期的 7 只是周日的别名，展开 `*` 时不能重复计算
      to = field === 'dayOfWeek' ? 6 : max
    } else {
      const [a, b, ...extra] = range.split('-')
      if (!a || b === '' || extra.length) return 'syntax'
      const start = parseValue(a, field)
      if (typeof start === 'string') return start
      from = start
      if (b === undefined) {
        // `5/10` 表示从 5 开始每隔 10
        to = stepText === undefined ? from : max
      } else {
        const end = parseValue(b, field)
        if (typeof end === 'string') return end
        to = end
      }
      if (from > to) return 'range'
    }
    for (let value = from; value <= to; value += step) values.add(field === 'dayOfWeek' ? value % 7 : value)
  }
  return values
}

export function parseCron(expression: string): CronResult {
  const parts = expression.trim().split(/\s+/)
  if (parts.length !== CRON_FIELDS.length) return { ok: false, error: { code: 'fieldCount' } }
  const sets = {} as Record<CronField, Set<number>>
  for (const [index, field] of CRON_FIELDS.entries()) {
    const parsed = parseField(parts[index] ?? '', field)
    if (typeof parsed === 'string') return { ok: false, error: { field, code: parsed } }
    sets[field] = parsed
  }
  return {
    ok: true,
    schedule: {
      ...sets,
      dayOfMonthRestricted: !parts[2]?.startsWith('*'),
      dayOfWeekRestricted: !parts[4]?.startsWith('*'),
    },
  }
}

function matchesDay(schedule: CronSchedule, date: Date) {
  if (!schedule.month.has(date.getMonth() + 1)) return false
  const dom = schedule.dayOfMonth.has(date.getDate())
  const dow = schedule.dayOfWeek.has(date.getDay())
  return schedule.dayOfMonthRestricted && schedule.dayOfWeekRestricted ? dom || dow : dom && dow
}

/** 最多向后查找的天数：覆盖 2 月 29 日的最长间隔（跨世纪非闰年时为 8 年） */
const MAX_LOOKAHEAD_DAYS = 366 * 8 + 1

/** 从 from 之后（不含）起的若干次执行时间，按运行环境的本地时区计算；永远不会触发时返回空数组（如 2 月 30 日） */
export function nextRuns(schedule: CronSchedule, from: Date, count: number): Date[] {
  const runs: Date[] = []
  const hours = [...schedule.hour].sort((a, b) => a - b)
  const minutes = [...schedule.minute].sort((a, b) => a - b)
  for (let offset = 0; offset < MAX_LOOKAHEAD_DAYS && runs.length < count; offset++) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset)
    if (!matchesDay(schedule, day)) continue
    for (const hour of hours) {
      for (const minute of minutes) {
        const run = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute)
        // 夏令时跳过的时刻并不存在，Date 会悄悄顺延，这里跳过
        if (run <= from || run.getHours() !== hour) continue
        runs.push(run)
        if (runs.length === count) return runs
      }
    }
  }
  return runs
}

/* ---------- 可视化配置与表达式互转 ---------- */

export const MINUTE_INTERVALS = [1, 5, 10, 15, 20, 30] as const

export type CronPreset =
  | { mode: 'minutes'; every: number }
  | { mode: 'hourly'; minute: number }
  | { mode: 'daily'; hour: number; minute: number }
  | { mode: 'weekly'; days: number[]; hour: number; minute: number }
  | { mode: 'monthly'; day: number; hour: number; minute: number }

export type CronMode = CronPreset['mode'] | 'custom'

export function buildCron(preset: CronPreset): string {
  switch (preset.mode) {
    case 'minutes':
      return preset.every === 1 ? '* * * * *' : `*/${preset.every} * * * *`
    case 'hourly':
      return `${preset.minute} * * * *`
    case 'daily':
      return `${preset.minute} ${preset.hour} * * *`
    case 'weekly':
      return `${preset.minute} ${preset.hour} * * ${[...new Set(preset.days)].sort((a, b) => a - b).join(',')}`
    case 'monthly':
      return `${preset.minute} ${preset.hour} ${preset.day} * *`
  }
}

/** 识别能用可视化方式编辑的表达式；其余返回 null，只能按表达式编辑 */
export function readPreset(expression: string): CronPreset | null {
  const result = parseCron(expression)
  if (!result.ok) return null
  const [minute = '', hour = '', dom = '', month = '', dow = ''] = expression.trim().split(/\s+/)
  if (month !== '*') return null
  const { schedule } = result
  const single = (raw: string) => (/^\d+$/.test(raw) ? Number(raw) : null)

  if (hour === '*' && dom === '*' && dow === '*') {
    if (minute === '*') return { mode: 'minutes', every: 1 }
    const every = /^\*\/(\d+)$/.exec(minute)
    if (every) {
      const value = Number(every[1])
      return (MINUTE_INTERVALS as readonly number[]).includes(value) ? { mode: 'minutes', every: value } : null
    }
    const at = single(minute)
    return at === null ? null : { mode: 'hourly', minute: at }
  }
  const m = single(minute)
  const h = single(hour)
  if (m === null || h === null) return null
  if (dom === '*' && dow === '*') return { mode: 'daily', hour: h, minute: m }
  if (dom === '*' && !dow.startsWith('*')) {
    return { mode: 'weekly', days: [...schedule.dayOfWeek].sort((a, b) => a - b), hour: h, minute: m }
  }
  const day = single(dom)
  return day !== null && dow === '*' ? { mode: 'monthly', day, hour: h, minute: m } : null
}
