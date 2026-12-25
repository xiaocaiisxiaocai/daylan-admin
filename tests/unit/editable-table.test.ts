import { describe, expect, it } from 'vitest'

import { toDelimited } from '@/lib/table/clipboard'
import {
  canRedo,
  canUndo,
  cellError,
  clampPosition,
  copyCell,
  displayCell,
  emptyHistory,
  HISTORY_LIMIT,
  parseCell,
  parseClipboard,
  parseDateText,
  pasteCells,
  record,
  redo,
  tabTarget,
  undo,
  type EditableColumn,
  type History,
} from '@/lib/table/editable'

type Line = { id: string; name: string; qty: number | null; unit: string; date: string; taxed: boolean }

const line = (patch: Partial<Line> = {}): Line => ({ id: 'a', name: '键盘', qty: 1200, unit: 'pc', date: '2026-01-05', taxed: true, ...patch })

const name: EditableColumn<Line> = {
  key: 'name',
  header: '名称',
  type: 'text',
  required: true,
  validate: (value, row, rows) => (rows.some((other) => other.id !== row.id && other.name === value) ? '名称重复' : undefined),
}
const qty: EditableColumn<Line> = { key: 'qty', header: '数量', type: 'number', min: 1, max: 9999, required: true }
const total: EditableColumn<Line> = { key: 'total', header: '合计', type: 'computed', value: (row) => String((row.qty ?? 0) * 2) }
const unit: EditableColumn<Line> = { key: 'unit', header: '单位', type: 'select', options: [{ value: 'pc', label: '件' }, { value: 'box', label: '箱' }] }
const date: EditableColumn<Line> = { key: 'date', header: '日期', type: 'date' }
const taxed: EditableColumn<Line> = { key: 'taxed', header: '含税', type: 'checkbox' }
const columns = [name, qty, total, unit, date, taxed]

describe('parseDateText', () => {
  it('接受常见写法并统一为 YYYY-MM-DD', () => {
    for (const text of ['2026-1-5', '2026/1/5', '2026.01.05', '2026年1月5日', '20260105', '２０２６／１／５']) {
      expect(parseDateText(text, 'zh-CN'), text).toBe('2026-01-05')
    }
  })
  it('不存在的日期不会被顺延成别的日期', () => {
    expect(parseDateText('2026-02-30', 'zh-CN')).toBeNull()
    expect(parseDateText('2026-13-01', 'zh-CN')).toBeNull()
    expect(parseDateText('2024-02-29', 'zh-CN')).toBe('2024-02-29')
  })
  it('月/日/年只在美式英文下接受', () => {
    expect(parseDateText('1/5/2026', 'en-US')).toBe('2026-01-05')
    expect(parseDateText('1/5/2026', 'zh-CN')).toBeNull()
  })
})

describe('parseCell', () => {
  it('数字：千分位、全角、负数可识别，文字被拒绝而不是变成 0', () => {
    expect(parseCell(qty, '1,200', 'zh-CN')).toEqual({ ok: true, value: 1200 })
    expect(parseCell(qty, '１２', 'zh-CN')).toEqual({ ok: true, value: 12 })
    expect(parseCell(qty, '-3', 'zh-CN')).toEqual({ ok: true, value: -3 })
    expect(parseCell(qty, '', 'zh-CN')).toEqual({ ok: true, value: null })
    expect(parseCell(qty, '十二', 'zh-CN')).toEqual({ ok: false })
  })
  it('单选：按值或显示文字匹配，不在选项中的被拒绝', () => {
    expect(parseCell(unit, ' 箱 ', 'zh-CN')).toEqual({ ok: true, value: 'box' })
    expect(parseCell(unit, 'BOX', 'zh-CN')).toEqual({ ok: true, value: 'box' })
    expect(parseCell(unit, '吨', 'zh-CN')).toEqual({ ok: false })
  })
  it('勾选与多行文字', () => {
    expect(parseCell(taxed, '是', 'zh-CN')).toEqual({ ok: true, value: true })
    expect(parseCell(taxed, 'FALSE', 'zh-CN')).toEqual({ ok: true, value: false })
    expect(parseCell(taxed, '可能', 'zh-CN')).toEqual({ ok: false })
    expect(parseCell(name, ' 第一行\r\n第二行 ', 'zh-CN')).toEqual({ ok: true, value: '第一行 第二行' })
  })
})

describe('显示与复制', () => {
  it('显示带千分位，复制用纯数字；单选显示文字', () => {
    expect(displayCell(qty, line(), 'zh-CN')).toBe('1,200')
    expect(copyCell(qty, line(), 'zh-CN')).toBe('1200')
    expect(displayCell(unit, line(), 'zh-CN')).toBe('件')
    expect(displayCell(total, line(), 'zh-CN')).toBe('2400')
    expect(displayCell(qty, line({ qty: null }), 'zh-CN')).toBe('')
  })
})

describe('cellError', () => {
  const check = (column: EditableColumn<Line>, row: Line, checkRequired = true, rows = [row]) => cellError(column, row, rows, { checkRequired })
  it('必填只在要求检查时报告，超出范围立即报告', () => {
    expect(check(name, line({ name: '' }), false)).toBeNull()
    expect(check(name, line({ name: '' }))).toEqual({ code: 'required' })
    expect(check(qty, line({ qty: 0 }), false)).toEqual({ code: 'min', limit: 1 })
    expect(check(qty, line({ qty: 10_000 }), false)).toEqual({ code: 'max', limit: 9999 })
  })
  it('业务校验能看到其他行；空值不触发', () => {
    expect(check(name, line(), true, [line(), line({ id: 'b' })])).toEqual({ code: 'custom', message: '名称重复' })
    expect(check(name, line({ name: '' }), false, [line({ name: '' }), line({ id: 'b', name: '' })])).toBeNull()
  })
})

describe('parseClipboard', () => {
  it('Excel 格式：行列、引号、单元格内换行，忽略末尾换行', () => {
    expect(parseClipboard('a\tb\r\nc\td\r\n')).toEqual([['a', 'b'], ['c', 'd']])
    expect(parseClipboard('"x\ty"\t"第一行\n第二行"\t"说""好"""')).toEqual([['x\ty', '第一行\n第二行', '说"好"']])
    expect(parseClipboard('a\t\t')).toEqual([['a', '', '']])
  })
  it('不成对或位于正文的引号按原样保留', () => {
    expect(parseClipboard('"旗舰"款\t15" 屏')).toEqual([['"旗舰"款', '15" 屏']])
    expect(parseClipboard('"未闭合\tb')).toEqual([['"未闭合', 'b']])
  })
  it('与复制互为逆操作，包括公式前的单引号', () => {
    const data = [['=SUM(A1)', '-2+3', 'a\tb'], ['普通', '说"好"', "'引用"]]
    expect(parseClipboard(toDelimited(data))).toEqual(data)
  })
})

describe('pasteCells', () => {
  let next = 0
  const createRow = () => line({ id: `new-${next++}`, name: '', qty: null })
  const base = { columns, locale: 'zh-CN', createRow }

  it('计算列占位但不写入，后面的列不错位；多出的列忽略', () => {
    const rows = [line()]
    const result = pasteCells({ ...base, rows, data: [['鼠标', '5', '忽略', '箱', '2026/2/1', '否', '多余']], at: { row: 0, column: 0 } })
    expect(result.rows[0]).toEqual({ id: 'a', name: '鼠标', qty: 5, unit: 'box', date: '2026-02-01', taxed: false })
    expect(result).toMatchObject({ applied: 5, skipped: 0, added: 0, dropped: 0 })
    // 不修改传入的数据，撤销依赖这一点
    expect(rows[0].name).toBe('键盘')
  })
  it('无法识别的内容跳过并计数，保留原值', () => {
    const result = pasteCells({ ...base, rows: [line()], data: [['很多', 'x', '吨']], at: { row: 0, column: 1 } })
    expect(result.rows[0]).toMatchObject({ qty: 1200, unit: 'pc' })
    expect(result).toMatchObject({ applied: 0, skipped: 2 })
  })
  it('行数不够时自动新增，受上限约束；没有 createRow 时丢弃', () => {
    const data = [['a'], ['b'], ['c'], ['d']]
    const limited = pasteCells({ ...base, rows: [line()], data, at: { row: 0, column: 0 }, maxRows: 3 })
    expect(limited.rows.map((row) => row.name)).toEqual(['a', 'b', 'c'])
    expect(limited).toMatchObject({ added: 2, dropped: 1 })
    expect(pasteCells({ ...base, createRow: undefined, rows: [line()], data, at: { row: 0, column: 0 } })).toMatchObject({ added: 0, dropped: 3 })
  })
})

describe('焦点移动', () => {
  const editable = [true, true, false, true]
  it('Tab 跳过只读列，行末换行，走到头离开表格', () => {
    expect(tabTarget({ row: 0, column: 1 }, 1, 2, editable)).toEqual({ row: 0, column: 3 })
    expect(tabTarget({ row: 0, column: 3 }, 1, 2, editable)).toEqual({ row: 1, column: 0 })
    expect(tabTarget({ row: 1, column: 3 }, 1, 2, editable)).toBeNull()
    expect(tabTarget({ row: 1, column: 0 }, -1, 2, editable)).toEqual({ row: 0, column: 3 })
    expect(tabTarget({ row: 0, column: 0 }, -1, 2, editable)).toBeNull()
  })
  it('全是只读列或没有列时不会死循环', () => {
    expect(tabTarget({ row: 0, column: 0 }, 1, 3, [false, false])).toBeNull()
    expect(tabTarget({ row: 0, column: 0 }, 1, 3, [])).toBeNull()
  })
  it('方向键不越界', () => {
    expect(clampPosition({ row: 5, column: -1 }, 3, 4)).toEqual({ row: 2, column: 0 })
    expect(clampPosition({ row: 1, column: 1 }, 0, 4)).toEqual({ row: 0, column: 1 })
  })
})

describe('撤销 / 重做', () => {
  const a = [line({ name: 'a' })]
  const b = [line({ name: 'b' })]
  const c = [line({ name: 'c' })]

  it('可来回切换；新的修改清空重做记录', () => {
    let history: History<Line> = record(record(emptyHistory, a, b), b, c)
    const first = undo(history, c)!
    expect(first.rows).toBe(b)
    expect(redo(first.history, b)!.rows).toBe(c)
    history = record(first.history, b, a)
    expect(canRedo(history, a)).toBe(false)
    expect(undo(history, a)!.rows).toBe(b)
  })
  it('外部替换数据后旧记录作废', () => {
    const history = record(emptyHistory, a, b)
    expect(canUndo(history, b)).toBe(true)
    expect(canUndo(history, c)).toBe(false)
    expect(undo(history, c)).toBeNull()
    expect(record(history, c, a).past).toEqual([c])
  })
  it('记录数有上限', () => {
    let history: History<Line> = emptyHistory
    let rows = a
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) {
      const after = [line({ name: String(i) })]
      history = record(history, rows, after)
      rows = after
    }
    expect(history.past).toHaveLength(HISTORY_LIMIT)
  })
})
