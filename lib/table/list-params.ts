/**
 * 服务端列表的 URL 参数协议（前后端共用）
 * ------------------------------------------------------------------
 * page / size    分页，从 1 开始
 * sort           "字段.asc" 或 "字段.desc"
 * q              全局搜索关键字
 * f              高级筛选：Query 的 JSON（只含已填完整的条件）
 * tz             客户端时区偏移（分钟），日期条件按用户本地日历日计算
 *
 * 解析一律宽容：非法值回退默认值而不是报错，URL 被手改或旧链接也能打开页面；
 * 但边界（最大页大小、条件数量、字符串长度）是硬限制，不允许通过参数放大服务端开销。
 */
import { z } from 'zod'

import { OPERATORS, activeConditions, emptyQuery, type Query } from './query'

export const PAGE_SIZES = [10, 20, 50] as const
export const DEFAULT_PAGE_SIZE = 10
export const MAX_PAGE_SIZE = 100
/** 导出全部时的行数上限，防止一次请求拖垮服务 */
export const MAX_EXPORT_ROWS = 5000

export type SortState = { id: string; desc: boolean }

const OPERATOR_VALUES = [...new Set(Object.values(OPERATORS).flat())] as [string, ...string[]]

const conditionSchema = z.object({
  id: z.string().max(40),
  field: z.string().max(40),
  operator: z.enum(OPERATOR_VALUES),
  value: z.union([z.string().max(200), z.array(z.string().max(100)).max(20)]).optional(),
  value2: z.string().max(200).optional(),
})

const querySchema = z.object({
  combinator: z.enum(['and', 'or']),
  conditions: z.array(conditionSchema).max(20),
})

export function parseQuery(raw: string | null | undefined): Query {
  if (!raw) return emptyQuery
  try {
    const parsed = querySchema.safeParse(JSON.parse(raw))
    return parsed.success ? (parsed.data as Query) : emptyQuery
  } catch {
    return emptyQuery
  }
}

/** 没有有效条件时返回 null，让 URL 保持干净 */
export function serializeQuery(query: Query): string | null {
  const conditions = activeConditions(query)
  if (!conditions.length) return null
  return JSON.stringify({ combinator: query.combinator, conditions })
}

export function parseSort(raw: string | null | undefined, allowed: readonly string[]): SortState | null {
  if (!raw) return null
  const index = raw.lastIndexOf('.')
  if (index <= 0) return null
  const id = raw.slice(0, index)
  const direction = raw.slice(index + 1)
  if (!allowed.includes(id) || (direction !== 'asc' && direction !== 'desc')) return null
  return { id, desc: direction === 'desc' }
}

export function serializeSort(sort: SortState | null | undefined): string | null {
  return sort ? `${sort.id}.${sort.desc ? 'desc' : 'asc'}` : null
}

export function parsePositiveInt(raw: string | null | undefined, fallback: number, max = Number.MAX_SAFE_INTEGER) {
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 1) return fallback
  return Math.min(value, max)
}

/** 逗号分隔的枚举参数：只保留合法值并去重 */
export function parseCsv<T extends string>(raw: string | null | undefined, allowed: readonly T[]): T[] {
  if (!raw) return []
  const list = raw.split(',').filter((item): item is T => (allowed as readonly string[]).includes(item))
  return [...new Set(list)]
}

export function parseTzOffset(raw: string | null | undefined): number | undefined {
  if (raw === null || raw === undefined || raw === '') return undefined
  const value = Number(raw)
  // 现实中的时区偏移范围为 UTC-12 ~ UTC+14，浏览器返回值再取反
  return Number.isInteger(value) && value >= -840 && value <= 720 ? value : undefined
}
