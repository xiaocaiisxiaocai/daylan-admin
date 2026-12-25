import { formatAmount, parseAmount } from '@/lib/inputs/format'

/**
 * 可编辑表格的纯逻辑：单元格解析与显示、校验、粘贴、焦点移动、撤销记录。
 * 单元格保存「干净值」：文本 string，数字 number | null，日期 'YYYY-MM-DD' | ''，单选 option.value | ''，勾选 boolean。
 */

export type CellValue = string | number | boolean | null | undefined
export type EditableRow = { id: string }

type BaseColumn<Row> = {
  /** 行数据中的字段名；计算列只作标识，不必是真实字段 */
  key: string
  header: string
  /** 列宽（像素），默认按类型决定 */
  width?: number
  /** 合计行内容；任意一列提供后显示合计行 */
  summary?: (rows: readonly Row[]) => string
}

type InputColumn<Row> = BaseColumn<Row> & {
  required?: boolean
  placeholder?: string
  /** 业务校验，返回错误文案；空值不会进入这里（由 required 负责） */
  validate?: (value: CellValue, row: Row, rows: readonly Row[]) => string | undefined
}

export type EditableColumn<Row extends EditableRow> =
  | (InputColumn<Row> & { type: 'text' })
  | (InputColumn<Row> & { type: 'number'; min?: number; max?: number; decimals?: number })
  | (InputColumn<Row> & { type: 'date' })
  | (InputColumn<Row> & { type: 'select'; options: readonly { value: string; label: string }[] })
  | (BaseColumn<Row> & { type: 'checkbox' })
  /** 由同一行其他字段算出，只读。不要在 onChange 里改写行数据来实现，否则撤销会失效 */
  | (BaseColumn<Row> & { type: 'computed'; value: (row: Row) => string; numeric?: boolean })

export const getCell = <Row extends EditableRow>(row: Row, key: string) => (row as unknown as Record<string, CellValue>)[key]
export const withCell = <Row extends EditableRow>(row: Row, key: string, value: CellValue): Row => ({ ...row, [key]: value })
export const isEmpty = (value: CellValue) => value === null || value === undefined || value === ''

/* ---------------- 解析与显示 ---------------- */

const pad = (value: number) => String(value).padStart(2, '0')

/** 接受 2026-1-5、2026/1/5、2026.1.5、2026年1月5日、20260105；英文环境另接受 1/5/2026。不存在的日期返回 null */
export function parseDateText(text: string, locale: string): string | null {
  const input = text.normalize('NFKC').trim()
  const ymd = /^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/.exec(input) ?? /^(\d{4})(\d{2})(\d{2})$/.exec(input)
  // 月/日/年 与 日/月/年 无法区分，只在界面语言为美式英文时接受，避免悄悄存成错误日期
  const mdy = !ymd && locale === 'en-US' ? /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(input) : null
  const parts = ymd ? [ymd[1], ymd[2], ymd[3]] : mdy ? [mdy[3], mdy[1], mdy[2]] : null
  if (!parts) return null
  const [year, month, day] = parts.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${year}-${pad(month)}-${pad(day)}`
}

const TRUE_TEXT = new Set(['true', '1', 'yes', 'y', '是', '√', '✓'])
const FALSE_TEXT = new Set(['false', '0', 'no', 'n', '否', '×', ''])

export type ParseResult = { ok: true; value: CellValue } | { ok: false }

/** 把键入或粘贴的文字转成单元格的值；无法识别时返回 ok: false，由界面提示，不猜测 */
export function parseCell<Row extends EditableRow>(column: EditableColumn<Row>, text: string, locale: string): ParseResult {
  const trimmed = text.trim()
  switch (column.type) {
    case 'text':
      // 单行输入框放不下换行，粘贴多行文字时合并为空格
      return { ok: true, value: trimmed.replace(/\s*[\r\n]+\s*/g, ' ') }
    case 'number': {
      if (!trimmed) return { ok: true, value: null }
      // 负数先接受再由范围校验提示「不能小于」，比「不是数字」更准确
      const value = parseAmount(trimmed, { decimals: column.decimals ?? 0, allowNegative: true })
      return value === null ? { ok: false } : { ok: true, value }
    }
    case 'date': {
      if (!trimmed) return { ok: true, value: '' }
      const value = parseDateText(trimmed, locale)
      return value === null ? { ok: false } : { ok: true, value }
    }
    case 'select': {
      if (!trimmed) return { ok: true, value: '' }
      const target = trimmed.toLowerCase()
      const option = column.options.find((item) => item.value.toLowerCase() === target || item.label.toLowerCase() === target)
      return option ? { ok: true, value: option.value } : { ok: false }
    }
    case 'checkbox': {
      const target = trimmed.toLowerCase()
      if (TRUE_TEXT.has(target)) return { ok: true, value: true }
      return FALSE_TEXT.has(target) ? { ok: true, value: false } : { ok: false }
    }
    case 'computed':
      return { ok: false }
  }
}

/** 单元格里显示的文字 */
export function displayCell<Row extends EditableRow>(column: EditableColumn<Row>, row: Row, locale: string): string {
  if (column.type === 'computed') return column.value(row)
  const value = getCell(row, column.key)
  if (isEmpty(value)) return ''
  if (column.type === 'number') return formatAmount(value as number, locale, column.decimals ?? 0)
  if (column.type === 'select') return column.options.find((option) => option.value === value)?.label ?? String(value)
  return String(value)
}

/** 复制到剪贴板的文字：数字不带千分位，粘贴到表格软件后仍是数字 */
export function copyCell<Row extends EditableRow>(column: EditableColumn<Row>, row: Row, locale: string): string {
  if (column.type === 'number') return String(getCell(row, column.key) ?? '')
  return displayCell(column, row, locale)
}

/* ---------------- 校验 ---------------- */

export type CellError = { code: 'required' } | { code: 'min' | 'max'; limit: number } | { code: 'custom'; message: string }

export function cellError<Row extends EditableRow>(
  column: EditableColumn<Row>,
  row: Row,
  rows: readonly Row[],
  { checkRequired }: { checkRequired: boolean },
): CellError | null {
  if (column.type === 'computed' || column.type === 'checkbox') return null
  const value = getCell(row, column.key)
  if (isEmpty(value)) return column.required && checkRequired ? { code: 'required' } : null
  if (column.type === 'number') {
    if (column.min !== undefined && (value as number) < column.min) return { code: 'min', limit: column.min }
    if (column.max !== undefined && (value as number) > column.max) return { code: 'max', limit: column.max }
  }
  const message = column.validate?.(value, row, rows)
  return message ? { code: 'custom', message } : null
}

/* ---------------- 粘贴 ---------------- */

/** 解析表格软件复制出的 TSV：支持引号包裹的单元格（内含制表符、换行、双写引号）。末尾的换行不算一行 */
export function parseClipboard(text: string): string[][] {
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  const input = text.replace(/\r\n?/g, '\n').replace(/\n$/, '')
  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted) {
      if (char !== '"') cell += char
      else if (input[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (char === '"' && cell === '' && isQuotedCell(input, i)) quoted = true
    else if (char === '\t' || char === '\n') {
      rows.at(-1)!.push(cell)
      cell = ''
      if (char === '\n') rows.push([])
    } else cell += char
  }
  rows.at(-1)!.push(cell)
  // 本项目复制时会在公式前补单引号（见 clipboard.ts），粘贴回来时还原
  return rows.map((row) => row.map((value) => value.replace(/^'(?=[=+\-@\t\r])/, '')))
}

/** 引号必须成对且紧跟分隔符才算包裹，否则是正文，例如 `"旗舰"款` */
function isQuotedCell(input: string, start: number): boolean {
  for (let i = start + 1; i < input.length; i++) {
    if (input[i] !== '"') continue
    if (input[i + 1] === '"') i++
    else return i + 1 === input.length || input[i + 1] === '\t' || input[i + 1] === '\n'
  }
  return false
}

export type PasteResult<Row> = {
  rows: Row[]
  /** 写入的单元格数 */
  applied: number
  /** 内容无法识别而跳过的单元格数（原值保留） */
  skipped: number
  /** 自动新增的行数 */
  added: number
  /** 超出行数上限或没有 createRow 而丢弃的行数 */
  dropped: number
}

/** 从起始单元格向右下铺开。计算列占位但不写入，保证后面的列不会错位；超出最后一列的内容忽略 */
export function pasteCells<Row extends EditableRow>({
  rows,
  columns,
  data,
  at,
  locale,
  createRow,
  maxRows = Number.POSITIVE_INFINITY,
}: {
  rows: readonly Row[]
  columns: readonly EditableColumn<Row>[]
  data: readonly string[][]
  at: { row: number; column: number }
  locale: string
  createRow?: () => Row
  maxRows?: number
}): PasteResult<Row> {
  const next = [...rows]
  const result = { applied: 0, skipped: 0, added: 0, dropped: 0 }
  for (const [offset, cells] of data.entries()) {
    const index = at.row + offset
    if (index >= next.length) {
      if (!createRow || next.length >= maxRows) {
        result.dropped++
        continue
      }
      next.push(createRow())
      result.added++
    }
    for (const [shift, text] of cells.entries()) {
      const column = columns[at.column + shift]
      if (!column || column.type === 'computed') continue
      const parsed = parseCell(column, text, locale)
      if (!parsed.ok) result.skipped++
      else {
        next[index] = withCell(next[index], column.key, parsed.value)
        result.applied++
      }
    }
  }
  return { rows: next, ...result }
}

/* ---------------- 焦点移动 ---------------- */

export type CellPosition = { row: number; column: number }

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0))

export const clampPosition = ({ row, column }: CellPosition, rowCount: number, columnCount: number): CellPosition => ({
  row: clamp(row, rowCount - 1),
  column: clamp(column, columnCount - 1),
})

/** Tab 的目标：跳过不可编辑的列，行末转到下一行；走到头返回 null，此时让焦点离开表格，不困住键盘用户 */
export function tabTarget(from: CellPosition, step: 1 | -1, rowCount: number, editable: readonly boolean[]): CellPosition | null {
  let { row, column } = from
  for (;;) {
    column += step
    if (column < 0 || column >= editable.length) {
      row += step
      column = step === 1 ? 0 : editable.length - 1
    }
    if (row < 0 || row >= rowCount || !editable.length) return null
    if (editable[column]) return { row, column }
    if (!editable.includes(true)) return null
  }
}

/* ---------------- 撤销 / 重做 ---------------- */

/** current 用来识别外部替换了数据（例如保存后重新加载）：此时旧记录作废，避免撤销回到别的数据上 */
export type History<Row> = { past: readonly Row[][]; future: readonly Row[][]; current: readonly Row[] | null }

export const HISTORY_LIMIT = 100
export const emptyHistory = { past: [], future: [], current: null }

const valid = <Row>(history: History<Row>, rows: readonly Row[]) => history.current === rows

export const canUndo = <Row>(history: History<Row>, rows: readonly Row[]) => valid(history, rows) && history.past.length > 0
export const canRedo = <Row>(history: History<Row>, rows: readonly Row[]) => valid(history, rows) && history.future.length > 0

export function record<Row>(history: History<Row>, before: readonly Row[], after: Row[]): History<Row> {
  const past = valid(history, before) ? history.past : []
  return { past: [...past, before as Row[]].slice(-HISTORY_LIMIT), future: [], current: after }
}

export function undo<Row>(history: History<Row>, rows: readonly Row[]): { history: History<Row>; rows: Row[] } | null {
  if (!canUndo(history, rows)) return null
  const target = history.past.at(-1)!
  return { rows: target, history: { past: history.past.slice(0, -1), future: [rows as Row[], ...history.future], current: target } }
}

export function redo<Row>(history: History<Row>, rows: readonly Row[]): { history: History<Row>; rows: Row[] } | null {
  if (!canRedo(history, rows)) return null
  const [target, ...future] = history.future
  return { rows: target, history: { past: [...history.past, rows as Row[]], future, current: target } }
}
