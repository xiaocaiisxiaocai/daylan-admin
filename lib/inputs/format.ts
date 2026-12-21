/**
 * 输入格式化与解析（纯函数）
 * 原则：展示用格式化文本，存储与提交用「干净值」（纯数字串 / number）。
 */

/** NFKC 归一化：中文输入法下的全角数字（１２３）、全角句点（．）统一为半角 */
const normalize = (text: string) => text.normalize('NFKC')

export const digitsOnly = (text: string) => normalize(text).replace(/\D/g, '')

export type PhoneCountry = {
  code: string
  /** 国家 / 地区在 i18n 中的 key 后缀 */
  id: 'CN' | 'US' | 'GB' | 'SG'
  /** 号码分组，例如 [3, 4, 4] → 138 0013 8000 */
  pattern: readonly number[]
  /** 号码是否有效的附加校验 */
  validate?: (digits: string) => boolean
}

export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
  { code: '+86', id: 'CN', pattern: [3, 4, 4], validate: (digits) => /^1[3-9]/.test(digits) },
  { code: '+1', id: 'US', pattern: [3, 3, 4] },
  { code: '+44', id: 'GB', pattern: [4, 6] },
  { code: '+65', id: 'SG', pattern: [4, 4], validate: (digits) => /^[3689]/.test(digits) },
]

const maxDigits = (country: PhoneCountry) => country.pattern.reduce((sum, size) => sum + size, 0)

/** 逐位分组；超出号码长度的部分被丢弃。输入过程中不补空格，删除时不会卡在分隔符上 */
export function formatPhone(country: PhoneCountry, input: string): string {
  const digits = digitsOnly(input).slice(0, maxDigits(country))
  const groups: string[] = []
  let cursor = 0
  for (const size of country.pattern) {
    if (cursor >= digits.length) break
    groups.push(digits.slice(cursor, cursor + size))
    cursor += size
  }
  return groups.join(' ')
}

export function isCompletePhone(country: PhoneCountry, input: string): boolean {
  const digits = digitsOnly(input)
  return digits.length === maxDigits(country) && (country.validate?.(digits) ?? true)
}

/**
 * 解析金额文本。接受千分位、货币符号、空格与全角字符；非法输入返回 null。
 * decimals 为允许的最大小数位，超出部分按四舍五入处理。
 */
export function parseAmount(text: string, { decimals = 2, allowNegative = false } = {}): number | null {
  const cleaned = normalize(text).replace(/[\s,¥$€£]/g, '')
  if (!cleaned) return null
  const pattern = allowNegative ? /^-?\d*\.?\d*$/ : /^\d*\.?\d*$/
  if (!pattern.test(cleaned) || cleaned === '.' || cleaned === '-' || cleaned === '-.') return null
  const value = Number(cleaned)
  if (!Number.isFinite(value)) return null
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

export function formatAmount(value: number, locale: string, decimals = 2): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value)
}

/** 字符数按「用户看到的字符」计算：emoji、组合字符算一个，而不是 UTF-16 码元数 */
export function countChars(text: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    let count = 0
    for (const _ of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) count++
    return count
  }
  return Array.from(text).length
}

export function truncateChars(text: string, max: number): string {
  if (countChars(text) <= max) return text
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    let result = ''
    let count = 0
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) {
      if (count === max) break
      result += segment
      count++
    }
    return result
  }
  return Array.from(text).slice(0, max).join('')
}
