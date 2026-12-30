import type { CsvTable } from './csv'

/**
 * 导入数据的列对应、取值与校验（纯函数）
 * 只支持文字与单选两种字段；单元格的值始终是字符串，无法识别的选项保留原文，由界面标出来让用户改。
 */

export type ImportField = {
  /** 行数据中的字段名，不能是 id 或 line */
  key: string
  header: string
  type: 'text' | 'select'
  required?: boolean
  /** 自动对应列名时的其他写法 */
  aliases?: readonly string[]
  /** 单选字段的选项；填选项的值或名称都能识别 */
  options?: readonly { value: string; label: string }[]
  /** 没有对应的列，或单元格留空时使用 */
  defaultValue?: string
  /** 文件内不能重复（不区分大小写） */
  unique?: boolean
  /** 返回错误文案；空值不会进入这里 */
  validate?: (value: string) => string | undefined
  /** 模板里的示例 */
  example?: string
  width?: number
}

export type ImportRow = { id: string; line: number; [key: string]: string | number }
export type ImportRecord = Record<string, string>
/** 字段名 → 文件中的列序号；null 表示不导入 */
export type ImportMapping = Record<string, number | null>
/** 服务端返回的问题，index 是提交数组中的下标 */
export type ImportIssue = { index: number; key: string; message: string }

const normalizeName = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[\s_\-*():]+/g, '')
const normalizeValue = (value: string) => value.trim().toLowerCase()
const textOf = (row: ImportRow, key: string) => String(row[key] ?? '')

/** 按列名自动对应；每一列最多用一次，前面的字段优先 */
export function autoMap(headers: readonly string[], fields: readonly ImportField[]): ImportMapping {
  const names = headers.map(normalizeName)
  const used = new Set<number>()
  return Object.fromEntries(
    fields.map((field) => {
      const targets = [field.header, field.key, ...(field.aliases ?? [])].map(normalizeName)
      const index = names.findIndex((name, position) => name !== '' && !used.has(position) && targets.includes(name))
      if (index === -1) return [field.key, null]
      used.add(index)
      return [field.key, index]
    }),
  )
}

/** 必填、没有默认值、又没有对应列的字段：每一行都会缺，必须先选列 */
export const unmappedRequired = (fields: readonly ImportField[], mapping: ImportMapping) =>
  fields.filter((field) => field.required && !field.defaultValue && mapping[field.key] == null)

function toValue(field: ImportField, text: string): string {
  const value = text.replace(/\s*[\r\n]+\s*/g, ' ').trim()
  if (!value) return field.defaultValue ?? ''
  if (field.type !== 'select') return value
  const target = normalizeValue(value)
  return field.options?.find((option) => normalizeValue(option.value) === target || normalizeValue(option.label) === target)?.value ?? value
}

export function buildRows(table: CsvTable, mapping: ImportMapping, fields: readonly ImportField[]): ImportRow[] {
  return table.rows.map((row) => ({
    ...Object.fromEntries(
      fields.map((field) => {
        const index = mapping[field.key]
        return [field.key, toValue(field, index == null ? '' : (row.cells[index] ?? ''))]
      }),
    ),
    id: String(row.line),
    line: row.line,
  }))
}

export const toRecord = (row: ImportRow, fields: readonly ImportField[]): ImportRecord =>
  Object.fromEntries(fields.map((field) => [field.key, textOf(row, field.key)]))

/** 重复的单元格 → 首次出现的行号。首次出现的那行不算错，否则两行都要改 */
export type Duplicates = Record<string, number>
const cellId = (rowId: string, key: string) => `${rowId}\n${key}`

export function findDuplicates(rows: readonly ImportRow[], fields: readonly ImportField[]): Duplicates {
  const duplicates: Duplicates = {}
  for (const field of fields) {
    if (!field.unique) continue
    const first = new Map<string, number>()
    for (const row of rows) {
      const value = normalizeValue(textOf(row, field.key))
      if (!value) continue
      const line = first.get(value)
      if (line === undefined) first.set(value, row.line)
      else duplicates[cellId(row.id, field.key)] = line
    }
  }
  return duplicates
}

/** 服务端拒绝的值：字段名 → 值 → 原因。按值记录，用户改掉后错误自动消失，改回来又会出现 */
export type Rejected = Record<string, Record<string, string>>

export function addRejected(rejected: Rejected, issues: readonly ImportIssue[], records: readonly ImportRecord[]): Rejected {
  const next = { ...rejected }
  for (const { index, key, message } of issues) {
    const value = records[index]?.[key]
    if (value) next[key] = { ...next[key], [normalizeValue(value)]: message }
  }
  return next
}

export type CellIssue =
  | { code: 'required' }
  | { code: 'option'; value: string }
  | { code: 'duplicate'; line: number }
  | { code: 'message'; message: string }

export type IssueContext = { duplicates: Duplicates; rejected: Rejected }

/** 用户填的值可能恰好是 constructor 之类，不能直接按属性取 */
const rejection = (rejected: Rejected, key: string, value: string) => {
  const reasons = rejected[key]
  return reasons && Object.hasOwn(reasons, value) ? reasons[value] : undefined
}

export function cellIssue(field: ImportField, row: ImportRow, { duplicates, rejected }: IssueContext): CellIssue | null {
  const value = textOf(row, field.key)
  if (!value) return field.required ? { code: 'required' } : null
  if (field.type === 'select' && !field.options?.some((option) => option.value === value)) return { code: 'option', value }
  const message = field.validate?.(value) ?? rejection(rejected, field.key, normalizeValue(value))
  if (message) return { code: 'message', message }
  const line = duplicates[cellId(row.id, field.key)]
  return line === undefined ? null : { code: 'duplicate', line }
}

/** 有问题的行 → 各字段的问题；没有问题的行不出现 */
export function findIssues(rows: readonly ImportRow[], fields: readonly ImportField[], context: IssueContext) {
  const result = new Map<string, { field: ImportField; issue: CellIssue }[]>()
  for (const row of rows) {
    const issues = fields.flatMap((field) => {
      const issue = cellIssue(field, row, context)
      return issue ? [{ field, issue }] : []
    })
    if (issues.length) result.set(row.id, issues)
  }
  return result
}

/**
 * 表格只显示一部分行，把它的修改合并回全部数据。
 * shown 是修改前显示的行：不在 next 里的就是被删除的；撤销删除时，next 会多出一行，按行号放回原位。
 */
export function mergeRows(all: readonly ImportRow[], shown: readonly ImportRow[], next: readonly ImportRow[]): ImportRow[] {
  const replaced = new Set([...shown, ...next].map((row) => row.id))
  return [...all.filter((row) => !replaced.has(row.id)), ...next].sort((a, b) => a.line - b.line)
}
