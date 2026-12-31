import type { Locale } from '@/lib/preferences/config'

/** 统一的格式化出口：日期、数字、金额全部随界面语言切换 */

/** 默认按运行环境的本地时区；会在服务端渲染的时刻请用 `<LocalDate>`，直接调用会因两端时区不同而不一致 */
export function formatDate(value: string | number | Date, locale: Locale, withTime = false, timeZone?: string) {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
  }).format(new Date(value))
}

const CJK = /[\u3400-\u9fff\uf900-\ufaff]/

/** 头像缩写：中文名取姓（首字），拉丁名取首尾单词首字母，如 "Alex Chen" → "AC" */
export function getInitials(name: string) {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  if (CJK.test(trimmed)) return trimmed.slice(0, 1)
  const words = trimmed.split(/\s+/)
  const first = words[0]?.[0] ?? ''
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? '') : ''
  return (first + last).toUpperCase()
}

export function formatNumber(value: number, locale: Locale, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatFileSize(bytes: number, locale: Locale) {
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, locale, { maximumFractionDigits: 1 })} KB`
  return `${formatNumber(bytes / 1024 / 1024, locale, { maximumFractionDigits: 1 })} MB`
}

export function formatCurrency(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatPercent(value: number, locale: Locale, digits = 1) {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatRelative(value: string | number | Date, locale: Locale) {
  const diff = (new Date(value).getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const abs = Math.abs(diff)
  if (abs < 60) return rtf.format(Math.round(diff), 'second')
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day')
  return formatDate(value, locale)
}
