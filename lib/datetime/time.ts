/**
 * 时间值处理（纯函数）
 * 时间统一用 "HH:mm"（可选 ":ss"）字符串表示：可序列化、可排序、可直接提交给接口，
 * 不携带日期与时区，避免「只选时间却带上某一天」带来的歧义。
 */

export type TimeParts = { hours: number; minutes: number; seconds: number }

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

export function parseTime(value: string | null | undefined): TimeParts | null {
  if (!value) return null
  const match = TIME_PATTERN.exec(value)
  if (!match) return null
  return { hours: Number(match[1]), minutes: Number(match[2]), seconds: Number(match[3] ?? 0) }
}

export function formatTime({ hours, minutes, seconds }: TimeParts, withSeconds = false) {
  return withSeconds ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(hours)}:${pad(minutes)}`
}

/** 把「某一天」与「HH:mm」合成本地时间；时间无效时保持当天 00:00 */
export function combineDateTime(date: Date, time: string | null | undefined): Date {
  const parts = parseTime(time) ?? { hours: 0, minutes: 0, seconds: 0 }
  const result = new Date(date)
  result.setHours(parts.hours, parts.minutes, parts.seconds, 0)
  return result
}

export function splitDateTime(date: Date): { date: Date; time: string } {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  return { date: day, time: formatTime({ hours: date.getHours(), minutes: date.getMinutes(), seconds: 0 }) }
}

/** 返回负数 / 0 / 正数；任一无效时视为相等，由调用方先做必填校验 */
export function compareTime(a: string | null | undefined, b: string | null | undefined) {
  const left = parseTime(a)
  const right = parseTime(b)
  if (!left || !right) return 0
  return left.hours * 3600 + left.minutes * 60 + left.seconds - (right.hours * 3600 + right.minutes * 60 + right.seconds)
}

/** 时间范围是否合法：默认要求结束晚于开始；允许跨夜（如 22:00 – 06:00）时结束可以早于开始，但不能相同 */
export function isValidTimeRange(start: string | null, end: string | null, allowOvernight = false) {
  if (!parseTime(start) || !parseTime(end)) return false
  const order = compareTime(end, start)
  return allowOvernight ? order !== 0 : order > 0
}

/** 毫秒转 "HH:MM:SS"；需要毫秒精度（秒表）时输出 "MM:SS.cc"（百分之一秒） */
export function formatDuration(ms: number, { centiseconds = false }: { centiseconds?: boolean } = {}) {
  const safe = Math.max(0, Math.floor(ms))
  const totalSeconds = Math.floor(safe / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (centiseconds) {
    const cs = Math.floor((safe % 1000) / 10)
    const head = hours > 0 ? `${pad(hours)}:${pad(minutes)}` : pad(minutes)
    return `${head}:${pad(seconds)}.${pad(cs)}`
  }
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

export const COMMON_TIME_ZONES = [
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
] as const

/** 指定时区的时钟文本（不依赖运行环境的本地时区） */
export function formatInTimeZone(date: Date, timeZone: string, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    ...options,
  }).format(date)
}

/**
 * 时区相对 UTC 的偏移标签，如 "GMT+8"、"GMT-5"、"GMT+5:30"、"GMT"。
 * 零偏移在不同 ICU 版本里会输出 "GMT" 或 "GMT+0"，这里统一为 "GMT"，保证各浏览器显示一致。
 */
export function getTimeZoneOffsetLabel(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(date)
  const label = parts.find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
  return label.replace(/^GMT[+-]0(?::00)?$/, 'GMT')
}
