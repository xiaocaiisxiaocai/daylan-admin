/**
 * 表格自定义查询（高级筛选）
 * ------------------------------------------------------------------
 * 纯函数、无 UI 依赖：前端本地筛选直接调用 applyQuery；
 * 改为服务端筛选时，把 Query 序列化后作为请求参数传给接口即可，结构保持不变。
 */

export type FieldType = 'text' | 'number' | 'enum' | 'date'

export type Operator =
  | 'contains'
  | 'notContains'
  | 'eq'
  | 'neq'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'
  | 'notIn'
  | 'on'
  | 'before'
  | 'after'
  | 'empty'
  | 'notEmpty'

/** 每种字段类型可用的运算符，第一个为默认值 */
export const OPERATORS: Record<FieldType, Operator[]> = {
  text: ['contains', 'notContains', 'eq', 'neq', 'startsWith', 'endsWith', 'empty', 'notEmpty'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'notEmpty'],
  enum: ['in', 'notIn', 'empty', 'notEmpty'],
  date: ['on', 'before', 'after', 'between', 'empty', 'notEmpty'],
}

/** 不需要输入值的运算符 */
export const VALUELESS: Operator[] = ['empty', 'notEmpty']

export type Condition = {
  id: string
  field: string
  operator: Operator
  /** enum 为数组；其余为字符串（date 为 yyyy-mm-dd） */
  value?: string | string[]
  /** between 的上界 */
  value2?: string
}

export type Combinator = 'and' | 'or'

export type Query = { combinator: Combinator; conditions: Condition[] }

export type QueryFieldOption = { value: string; label: string }

export type QueryField<TData> = {
  id: string
  label: string
  type: FieldType
  options?: QueryFieldOption[]
  getValue: (row: TData) => unknown
}

export const emptyQuery: Query = { combinator: 'and', conditions: [] }

let seed = 0
export const createConditionId = () => `c${Date.now().toString(36)}${(seed++).toString(36)}`

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)

/** 条件是否填写完整；不完整的条件不参与筛选（边输入边生效，不会因半成品条件清空结果） */
export function isConditionComplete(condition: Condition) {
  if (VALUELESS.includes(condition.operator)) return true
  if (isBlank(condition.value)) return false
  if (condition.operator === 'between') return !isBlank(condition.value2)
  return true
}

export function activeConditions(query: Query) {
  return query.conditions.filter(isConditionComplete)
}

export type QueryOptions = {
  /**
   * 用户所在时区相对 UTC 的偏移（分钟，即浏览器的 `Date#getTimezoneOffset()`，东八区为 -480）。
   * 服务端筛选必须传入：服务器通常运行在 UTC，不传会让东八区晚间的数据被算到前一天。
   * 前端本地筛选不传，直接使用运行环境的本地时区。
   */
  tzOffsetMinutes?: number
}

/** 用户本地日历日 yyyy-mm-dd（与 <input type="date"> 的取值一致；直接用 UTC 会让东八区晚间的数据错位一天） */
const dayKey = (value: unknown, tzOffsetMinutes?: number) => {
  if (typeof value !== 'string' && !(value instanceof Date)) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const pad = (n: number) => String(n).padStart(2, '0')
  if (tzOffsetMinutes === undefined) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  }
  const shifted = new Date(date.getTime() - tzOffsetMinutes * 60_000)
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`
}

function matches(raw: unknown, condition: Condition, type: FieldType, options: QueryOptions): boolean {
  const { operator, value, value2 } = condition
  if (operator === 'empty') return isBlank(raw)
  if (operator === 'notEmpty') return !isBlank(raw)

  switch (type) {
    case 'text': {
      const text = String(raw ?? '').toLowerCase()
      const needle = String(value ?? '').toLowerCase()
      if (operator === 'contains') return text.includes(needle)
      if (operator === 'notContains') return !text.includes(needle)
      if (operator === 'eq') return text === needle
      if (operator === 'neq') return text !== needle
      if (operator === 'startsWith') return text.startsWith(needle)
      if (operator === 'endsWith') return text.endsWith(needle)
      return true
    }
    case 'number': {
      const num = Number(raw)
      const a = Number(value)
      const b = Number(value2)
      if (Number.isNaN(num)) return false
      if (operator === 'eq') return num === a
      if (operator === 'neq') return num !== a
      if (operator === 'gt') return num > a
      if (operator === 'gte') return num >= a
      if (operator === 'lt') return num < a
      if (operator === 'lte') return num <= a
      if (operator === 'between') return num >= Math.min(a, b) && num <= Math.max(a, b)
      return true
    }
    case 'enum': {
      const list = Array.isArray(value) ? value : [String(value)]
      const hit = list.includes(String(raw))
      return operator === 'notIn' ? !hit : hit
    }
    case 'date': {
      const day = dayKey(raw, options.tzOffsetMinutes)
      if (!day) return false
      const a = String(value)
      const b = String(value2 ?? '')
      if (operator === 'on') return day === a
      if (operator === 'before') return day < a
      if (operator === 'after') return day > a
      if (operator === 'between') return day >= (a < b ? a : b) && day <= (a < b ? b : a)
      return true
    }
  }
}

export function applyQuery<TData>(
  rows: TData[],
  query: Query,
  fields: QueryField<TData>[],
  options: QueryOptions = {},
): TData[] {
  const conditions = activeConditions(query)
  if (!conditions.length) return rows
  const byId = new Map(fields.map((field) => [field.id, field]))
  const checks = conditions.flatMap((condition) => {
    const field = byId.get(condition.field)
    return field ? [(row: TData) => matches(field.getValue(row), condition, field.type, options)] : []
  })
  if (!checks.length) return rows
  return rows.filter((row) =>
    query.combinator === 'and' ? checks.every((check) => check(row)) : checks.some((check) => check(row)),
  )
}
