'use client'

import { CalendarIcon, PlusIcon, Redo2Icon, Trash2Icon, Undo2Icon } from 'lucide-react'
import { memo, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react'

import { useDateFnsLocale } from '@/components/datetime/use-date-locale'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { dayKey } from '@/lib/datetime/calendar'
import type { Translate } from '@/lib/i18n'
import { formatAmount } from '@/lib/inputs/format'
import { toDelimited } from '@/lib/table/clipboard'
import {
  canRedo,
  canUndo,
  cellError,
  clampPosition,
  copyCell,
  displayCell,
  emptyHistory,
  getCell,
  isEmpty,
  parseCell,
  parseClipboard,
  pasteCells,
  record,
  redo,
  tabTarget,
  undo,
  withCell,
  type CellPosition,
  type CellValue,
  type EditableColumn,
  type EditableRow,
  type History,
} from '@/lib/table/editable'

export type { EditableColumn, EditableRow }

export type EditableTableHandle<Row> = {
  /** 提交前调用：全部有效时返回最新数据；否则显示错误、把焦点移到第一处错误并返回 null */
  validate: () => Row[] | null
}

const DEFAULT_WIDTH = { text: 200, number: 120, date: 160, select: 130, checkbox: 80, computed: 130 } as const

/** 输入法组合中的按键（选词用的回车、方向键）不是给表格的 */
const isComposing = (event: React.KeyboardEvent) => event.nativeEvent.isComposing || event.keyCode === 229
const same = (a: CellValue, b: CellValue) => a === b || (isEmpty(a) && isEmpty(b))
const invalidKey = (row: EditableRow, column: { key: string }) => `${row.id}\n${column.key}`

/** 单元格的错误文案；没有错误返回 null */
function describeError<Row extends EditableRow>(
  row: Row,
  column: EditableColumn<Row>,
  source: { rows: readonly Row[]; invalid: Record<string, string>; required: boolean },
  t: Translate,
  locale: string,
): string | null {
  if (source.invalid[invalidKey(row, column)] !== undefined) {
    return t(column.type === 'date' ? 'kit.editable.errors.date' : 'kit.editable.errors.number')
  }
  const error = cellError(column, row, source.rows, { checkRequired: source.required })
  if (!error) return null
  if (error.code === 'custom') return error.message
  if (error.code === 'required') return t('kit.editable.errors.required')
  const decimals = column.type === 'number' ? (column.decimals ?? 0) : 0
  return t(`kit.editable.errors.${error.code}`, { limit: formatAmount(error.limit, locale, decimals) })
}

/**
 * 可编辑表格：用于订单明细、报价单、批量录入等一次改多行的场景；只读列表用 DataTable。
 *  - 每个单元格始终是真实的输入控件。选中时文字全选，直接输入即替换（中文输入法首字母不会丢），F2 或再次点击则在原文上修改
 *  - 方向键 / Tab / Enter 在单元格间移动，整个表格只占一个 Tab 停靠点；最后一格再按 Tab 离开表格
 *  - 可从 Excel 等表格软件粘贴多行多列；无法识别的内容跳过并告知，不猜测
 *  - 无法识别的键入内容（如数量填「abc」）原样保留并标红，不写入数据，也不悄悄丢弃
 *  - 受控：onChange 传出新数组，请原样存回，撤销依赖引用相等
 *  - 移动焦点或修改一格时只重新渲染受影响的行；columns 请用 useMemo 保持引用稳定，否则每次修改都会重画整张表
 */
export function EditableTable<Row extends EditableRow>({
  ref,
  label,
  rows,
  columns,
  onChange,
  createRow,
  maxRows,
  checkRequired: initialCheckRequired = false,
}: {
  ref?: Ref<EditableTableHandle<Row>>
  /** 读屏器播报的表格名称 */
  label: string
  rows: readonly Row[]
  columns: readonly EditableColumn<Row>[]
  onChange: (rows: Row[]) => void
  /** 提供后可以添加行，粘贴时行数不够也会自动补；id 必须唯一 */
  createRow?: () => Row
  maxRows?: number
  /** 一开始就提示必填，用于已经有内容的数据（如导入）；默认在第一次提交后才提示 */
  checkRequired?: boolean
}) {
  const { t, locale } = useI18n()
  const helpId = useId()
  const tableRef = useRef<HTMLTableElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  // 一次按键里可能连续发生「提交单元格」和「插入行」，此时 props 还没更新，以 latest 为准
  const latest = useRef({ rows, invalid: {} as Record<string, string> })
  const pendingFocus = useRef<CellPosition | null>(null)
  const [active, setActive] = useState<CellPosition>({ row: 0, column: 0 })
  const [history, setHistory] = useState<History<Row>>(emptyHistory)
  /** 无法识别的键入内容，按单元格保存 */
  const [invalid, setInvalid] = useState<Record<string, string>>({})
  const [checkRequired, setCheckRequired] = useState(initialCheckRequired)
  const [status, setStatus] = useState('')

  const full = maxRows !== undefined && rows.length >= maxRows
  const current = clampPosition(active, rows.length, columns.length + 1)
  const editable = columns.map((column) => column.type !== 'computed')

  const focusCell = ({ row, column }: CellPosition) => {
    const cell = tableRef.current?.querySelector<HTMLElement>(`[data-row="${row}"][data-column="${column}"]`)
    ;(cell?.querySelector<HTMLElement>('[data-cell-control]') ?? cell)?.focus()
  }

  useLayoutEffect(() => {
    latest.current.rows = rows
    const target = pendingFocus.current
    if (!target) return
    pendingFocus.current = null
    if (rows.length) focusCell(clampPosition(target, rows.length, columns.length + 1))
    else addRef.current?.focus()
  })

  const updateInvalid = (next: Record<string, string>) => {
    latest.current.invalid = next
    setInvalid(next)
  }
  const clearInvalid = (match: (key: string) => boolean) => {
    const entries = Object.entries(latest.current.invalid)
    const kept = entries.filter(([key]) => !match(key))
    if (kept.length !== entries.length) updateInvalid(Object.fromEntries(kept))
  }

  const emit = (next: Row[]) => {
    const before = latest.current.rows
    latest.current.rows = next
    setHistory((value) => record(value, before, next))
    onChange(next)
  }

  const commitCell = (rowId: string, column: EditableColumn<Row>, value: CellValue) => {
    const before = latest.current.rows
    const row = before.find((item) => item.id === rowId)
    if (!row) return
    clearInvalid((key) => key === invalidKey(row, column))
    if (same(getCell(row, column.key), value)) return
    emit(before.map((item) => (item === row ? withCell(row, column.key, value) : item)))
    setStatus('')
  }

  const insertRow = (index: number) => {
    const before = latest.current.rows
    if (!createRow || (maxRows !== undefined && before.length >= maxRows)) return
    emit([...before.slice(0, index), createRow(), ...before.slice(index)])
    pendingFocus.current = { row: index, column: Math.max(editable.indexOf(true), 0) }
    setStatus('')
  }

  const removeRow = (index: number) => {
    const before = latest.current.rows
    const row = before[index]
    if (!row) return
    clearInvalid((key) => key.startsWith(`${row.id}\n`))
    emit(before.filter((item) => item !== row))
    pendingFocus.current = { row: index, column: columns.length }
    setStatus(t('kit.editable.removed', { row: index + 1 }))
  }

  const travel = (direction: 'undo' | 'redo', refocus: boolean) => {
    const step = (direction === 'undo' ? undo : redo)(history, latest.current.rows)
    if (!step) return
    latest.current.rows = step.rows
    updateInvalid({})
    setHistory(step.history)
    onChange(step.rows)
    setStatus(t(direction === 'undo' ? 'kit.editable.undone' : 'kit.editable.redone'))
    if (refocus) pendingFocus.current = current
  }

  const errors = useMemo(
    () => rows.map((row) => columns.map((column) => describeError(row, column, { rows, invalid, required: checkRequired }, t, locale))),
    [rows, columns, invalid, checkRequired, t, locale],
  )

  // 交给各行的操作引用固定，内部始终调用最新的处理函数，这样 memo 才有效
  const handlers = useRef<RowActions<Row> | null>(null)
  useLayoutEffect(() => {
    handlers.current = {
      commit: commitCell,
      reject: (rowId, column, text) => updateInvalid({ ...latest.current.invalid, [invalidKey({ id: rowId }, column)]: text }),
      revert: (rowId, column) => clearInvalid((key) => key === invalidKey({ id: rowId }, column)),
      remove: (rowId) => removeRow(latest.current.rows.findIndex((row) => row.id === rowId)),
    }
  })
  const [actions] = useState<RowActions<Row>>(() => ({
    commit: (...args) => handlers.current?.commit(...args),
    reject: (...args) => handlers.current?.reject(...args),
    revert: (...args) => handlers.current?.revert(...args),
    remove: (...args) => handlers.current?.remove(...args),
  }))

  useImperativeHandle(ref, () => ({
    validate: () => {
      // 用快捷键保存时焦点还在单元格里，先让它提交
      const focused = document.activeElement
      if (focused instanceof HTMLElement && tableRef.current?.contains(focused)) focused.blur()
      setCheckRequired(true)
      const all = latest.current.rows as Row[]
      const source = { rows: all, invalid: latest.current.invalid, required: true }
      const failures = all.flatMap((row, rowIndex) =>
        columns.flatMap((column, columnIndex) => (describeError(row, column, source, t, locale) ? [{ row: rowIndex, column: columnIndex }] : [])),
      )
      if (!failures.length) {
        setStatus('')
        return all
      }
      focusCell(failures[0])
      setStatus(t('kit.editable.failures', { count: failures.length }))
      return null
    },
  }))

  /** 事件所在的单元格。日历浮层通过 portal 渲染，事件会冒泡到这里，但不属于任何单元格 */
  const locate = (target: EventTarget) => {
    const cell = target instanceof Element ? target.closest<HTMLElement>('[data-row]') : null
    if (!cell || !tableRef.current?.contains(cell)) return null
    return { row: Number(cell.dataset.row), column: Number(cell.dataset.column) }
  }
  const isEditing = (target: EventTarget) => target instanceof HTMLElement && target.dataset.editing !== undefined

  const onKeyDown = (event: React.KeyboardEvent<HTMLTableElement>) => {
    const at = locate(event.target)
    if (!at || isComposing(event)) return
    const mod = event.ctrlKey || event.metaKey
    const go = (target: CellPosition) => {
      event.preventDefault()
      focusCell(clampPosition(target, rows.length, columns.length + 1))
    }

    if (mod && !event.altKey && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      travel(event.shiftKey ? 'redo' : 'undo', true)
      return
    }
    if (mod && !event.altKey && event.key.toLowerCase() === 'y') {
      event.preventDefault()
      travel('redo', true)
      return
    }
    // 其余带 Alt 的组合留给浏览器与下拉控件（Alt + ↓ 展开选项）
    if (event.altKey) return
    // 选项列表展开时，方向键与回车由它自己处理
    if (event.target instanceof HTMLSelectElement && isOpen(event.target)) return

    switch (event.key) {
      case 'Enter':
        if (mod) {
          event.preventDefault()
          insertRow(at.row + 1)
        } else if (at.column < columns.length) go({ row: at.row + (event.shiftKey ? -1 : 1), column: at.column })
        break
      case 'Tab': {
        const target = tabTarget(at, event.shiftKey ? -1 : 1, rows.length, editable)
        if (target) go(target)
        break
      }
      case 'ArrowUp':
        go({ row: at.row - 1, column: at.column })
        break
      case 'ArrowDown':
        go({ row: at.row + 1, column: at.column })
        break
      case 'ArrowLeft':
        go({ row: at.row, column: at.column - 1 })
        break
      case 'ArrowRight':
        go({ row: at.row, column: at.column + 1 })
        break
      case 'Home':
        go({ row: mod ? 0 : at.row, column: 0 })
        break
      case 'End':
        go({ row: mod ? rows.length - 1 : at.row, column: columns.length - 1 })
        break
    }
  }

  const onCopy = (event: React.ClipboardEvent, cut = false) => {
    const at = locate(event.target)
    const column = at && columns[at.column]
    const row = at && (latest.current.rows[at.row] as Row | undefined)
    if (!column || !row || isEditing(event.target) || latest.current.invalid[invalidKey(row, column)] !== undefined) return
    event.preventDefault()
    event.clipboardData.setData('text/plain', toDelimited([[copyCell(column, row, locale)]]))
    if (cut && column.type !== 'computed' && column.type !== 'checkbox') commitCell(row.id, column, column.type === 'number' ? null : '')
  }

  const onPaste = (event: React.ClipboardEvent) => {
    const at = locate(event.target)
    if (!at || at.column >= columns.length || isEditing(event.target)) return
    const text = event.clipboardData.getData('text/plain')
    if (!text) return
    const data = parseClipboard(text)
    // 单个普通值交给输入框自己处理，等同于键入，识别不了时能看到原文
    if (event.target instanceof HTMLInputElement && data.length === 1 && data[0].length === 1 && data[0][0] === text.trim()) return
    event.preventDefault()
    const before = latest.current.rows as readonly Row[]
    const result = pasteCells({ rows: before, columns, data, at, locale, createRow, maxRows })
    if (result.applied || result.added) {
      const touched = new Set(
        before.slice(at.row, at.row + data.length).flatMap((row, offset) => columns.slice(at.column, at.column + data[offset].length).map((column) => invalidKey(row, column))),
      )
      clearInvalid((key) => touched.has(key))
      emit(result.rows)
    }
    setStatus(
      [
        t('kit.editable.pasted', { count: result.applied }),
        result.added ? t('kit.editable.pastedAdded', { count: result.added }) : '',
        result.skipped ? t('kit.editable.pastedSkipped', { count: result.skipped }) : '',
        result.dropped ? t('kit.editable.pastedDropped', { count: result.dropped }) : '',
      ]
        .filter(Boolean)
        .join(t('kit.editable.separator')),
    )
  }

  const width = columns.reduce((sum, column) => sum + (column.width ?? DEFAULT_WIDTH[column.type]), 96)
  const hasSummary = columns.some((column) => column.summary)

  return (
    <div className="editable-table">
      <div className="editable-table__frame">
        <Table
          ref={tableRef}
          role="grid"
          aria-label={label}
          aria-describedby={helpId}
          className="editable-table__table"
          style={{ minWidth: width }}
          onKeyDown={onKeyDown}
          onFocus={(event) => {
            const at = locate(event.target)
            if (at && (at.row !== active.row || at.column !== active.column)) setActive(at)
          }}
          onCopy={(event) => onCopy(event)}
          onCut={(event) => onCopy(event, true)}
          onPaste={onPaste}
        >
          <colgroup>
            <col style={{ width: 48 }} />
            {columns.map((column) => (
              <col key={column.key} style={{ width: column.width ?? DEFAULT_WIDTH[column.type] }} />
            ))}
            <col style={{ width: 48 }} />
          </colgroup>
          <TableHeader>
            <TableRow className="editable-table__head-row">
              <TableHead className="editable-table__number">
                <span className="sr-only">{t('kit.editable.rowNumber')}</span>
                <span aria-hidden="true">#</span>
              </TableHead>
              {columns.map((column) => (
                <TableHead key={column.key} data-align={alignOf(column)} className="editable-table__head">
                  {column.header}
                </TableHead>
              ))}
              <TableHead>
                <span className="sr-only">{t('common.actions')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, rowIndex) => (
              <EditableTableRow
                key={row.id}
                row={row}
                index={rowIndex}
                columns={columns}
                activeColumn={current.row === rowIndex ? current.column : -1}
                last={rowIndex === rows.length - 1}
                errors={errors[rowIndex]}
                invalidTexts={columns.map((column) => invalid[invalidKey(row, column)])}
                actions={actions}
              />
            ))}
            {rows.length ? null : (
              <TableRow>
                <TableCell colSpan={columns.length + 2} className="editable-table__empty">
                  {t('common.noData')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          {hasSummary && rows.length ? (
            <TableFooter>
              <TableRow>
                <TableCell />
                {columns.map((column) => (
                  <TableCell key={column.key} data-align={alignOf(column)} className="editable-table__summary">
                    {column.summary?.(rows)}
                  </TableCell>
                ))}
                <TableCell />
              </TableRow>
            </TableFooter>
          ) : null}
        </Table>
      </div>

      <div className="editable-table__bar">
        {createRow ? (
          <Button ref={addRef} variant="outline" size="sm" disabled={full} onClick={() => insertRow(rows.length)}>
            <PlusIcon data-icon="inline-start" />
            {t('kit.editable.addRow')}
          </Button>
        ) : null}
        {/* 连续按撤销到头时按钮变为不可用，保留焦点，键盘用户不会被甩回页面开头 */}
        <Button variant="ghost" size="icon-sm" focusableWhenDisabled disabled={!canUndo(history, rows)} aria-label={t('common.undo')} onClick={() => travel('undo', false)}>
          <Undo2Icon />
        </Button>
        <Button variant="ghost" size="icon-sm" focusableWhenDisabled disabled={!canRedo(history, rows)} aria-label={t('kit.editable.redo')} onClick={() => travel('redo', false)}>
          <Redo2Icon />
        </Button>
        <p role="status" className="editable-table__status">
          {status}
        </p>
      </div>
      <p id={helpId} className="sr-only">
        {t('kit.editable.help')}
      </p>
    </div>
  )
}

const alignOf = (column: { type: string; numeric?: boolean }) => (column.type === 'number' || column.numeric ? 'end' : undefined)

/** 旧浏览器不支持 :open，按未展开处理 */
function isOpen(select: HTMLSelectElement) {
  try {
    return select.matches(':open')
  } catch {
    return false
  }
}

type RowActions<Row extends EditableRow> = {
  commit: (rowId: string, column: EditableColumn<Row>, value: CellValue) => void
  reject: (rowId: string, column: EditableColumn<Row>, text: string) => void
  revert: (rowId: string, column: EditableColumn<Row>) => void
  remove: (rowId: string) => void
}

type RowProps<Row extends EditableRow> = {
  row: Row
  index: number
  columns: readonly EditableColumn<Row>[]
  /** Tab 停靠点在本行的第几列；不在本行为 -1 */
  activeColumn: number
  last: boolean
  errors: readonly (string | null)[]
  invalidTexts: readonly (string | undefined)[]
  actions: RowActions<Row>
}

const sameList = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((item, index) => item === b[index])

/** errors 与 invalidTexts 每次都是新数组，按内容比较；其余按引用比较 */
function sameRowProps<Row extends EditableRow>(a: RowProps<Row>, b: RowProps<Row>) {
  return (
    a.row === b.row &&
    a.index === b.index &&
    a.columns === b.columns &&
    a.activeColumn === b.activeColumn &&
    a.last === b.last &&
    a.actions === b.actions &&
    sameList(a.errors, b.errors) &&
    sameList(a.invalidTexts, b.invalidTexts)
  )
}

function RowView<Row extends EditableRow>({ row, index, columns, activeColumn, last, errors, invalidTexts, actions }: RowProps<Row>) {
  const { t } = useI18n()
  return (
    <TableRow className="editable-table__row">
      <TableHead scope="row" className="editable-table__number">
        {index + 1}
      </TableHead>
      {columns.map((column, columnIndex) => (
        <EditableCell
          key={column.key}
          column={column}
          row={row}
          position={{ row: index, column: columnIndex }}
          active={activeColumn === columnIndex}
          last={last}
          invalidText={invalidTexts[columnIndex]}
          error={errors[columnIndex]}
          onCommit={(value) => actions.commit(row.id, column, value)}
          onReject={(text) => actions.reject(row.id, column, text)}
          onRevert={() => actions.revert(row.id, column)}
        />
      ))}
      <TableCell data-row={index} data-column={columns.length} className="editable-table__action">
        <Button
          data-cell-control
          variant="ghost"
          size="icon-sm"
          tabIndex={activeColumn === columns.length ? 0 : -1}
          aria-label={t('kit.editable.removeRow', { row: index + 1 })}
          onClick={() => actions.remove(row.id)}
        >
          <Trash2Icon />
        </Button>
      </TableCell>
    </TableRow>
  )
}

// memo 会丢掉泛型参数，这里还原
const EditableTableRow = memo(RowView, sameRowProps) as typeof RowView

type CellProps<Row extends EditableRow> = {
  column: EditableColumn<Row>
  row: Row
  position: CellPosition
  /** 表格的 Tab 停靠点 */
  active: boolean
  last: boolean
  invalidText: string | undefined
  error: string | null
  onCommit: (value: CellValue) => void
  onReject: (text: string) => void
  onRevert: () => void
}

function EditableCell<Row extends EditableRow>(props: CellProps<Row>) {
  const { column, row, position, active, last, error, onCommit } = props
  const { t, locale } = useI18n()
  const errorId = useId()

  const td = { 'data-row': position.row, 'data-column': position.column, 'data-invalid': error ? true : undefined, className: 'editable-table__cell' }
  const control = {
    'data-cell-control': true,
    tabIndex: active ? 0 : -1,
    'aria-label': t('kit.editable.cell', { column: column.header, row: position.row + 1 }),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  }
  // 提示浮在单元格外，不占行高：否则点「保存」时提交引起行高变化，按钮在按下与松开之间移位，点击会丢失。
  // 末行向上展开，避免被横向滚动容器裁掉
  const message = error ? (
    <p id={errorId} data-side={last ? 'top' : 'bottom'} className="editable-table__error">
      {error}
    </p>
  ) : null

  if (column.type === 'computed') {
    return (
      <TableCell {...td} tabIndex={control.tabIndex} aria-readonly="true" data-align={alignOf(column)} className="editable-table__cell editable-table__computed">
        {column.value(row)}
      </TableCell>
    )
  }
  if (column.type === 'checkbox') {
    return (
      <TableCell {...td}>
        <span className="editable-table__check">
          <Checkbox {...control} checked={getCell(row, column.key) === true} onCheckedChange={(checked) => onCommit(checked)} />
        </span>
      </TableCell>
    )
  }
  if (column.type === 'select') {
    const value = String(getCell(row, column.key) ?? '')
    const known = !value || column.options.some((option) => option.value === value)
    return (
      <TableCell {...td}>
        <NativeSelect
          {...control}
          className="editable-table__select"
          data-empty={!value || undefined}
          value={value}
          onChange={(event) => onCommit(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Delete' || event.key === 'Backspace') onCommit('')
            else if (event.key === 'F2') event.currentTarget.showPicker?.()
          }}
        >
          <NativeSelectOption value="">{column.placeholder ?? t('common.selectPlaceholder')}</NativeSelectOption>
          {/* 选项已下线的历史值仍要显示出来，不能看起来像没填 */}
          {known ? null : <NativeSelectOption value={value}>{value}</NativeSelectOption>}
          {column.options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {message}
      </TableCell>
    )
  }
  return (
    <TableCell {...td}>
      <InputCell {...props} column={column} control={control} locale={locale} />
      {message}
    </TableCell>
  )
}

/** 文本、数字、日期共用。draft 为 null 表示「选中」状态，否则是「编辑」状态 */
function InputCell<Row extends EditableRow>({
  column,
  row,
  position,
  active,
  invalidText,
  onCommit,
  onReject,
  onRevert,
  control,
  locale,
}: CellProps<Row> & {
  column: Extract<EditableColumn<Row>, { type: 'text' | 'number' | 'date' }>
  control: React.ComponentProps<'input'>
  locale: string
}) {
  const { t } = useI18n()
  const calendarLocale = useDateFnsLocale()
  const input = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const text = draft ?? invalidText ?? displayCell(column, row, locale)

  // 选中状态下文字始终全选：提交后留在原格、按 Esc、撤销之后，直接输入仍是替换
  useLayoutEffect(() => {
    if (draft === null && document.activeElement === input.current) input.current?.select()
  }, [draft, text])

  const commit = () => {
    if (draft === null) return
    const parsed = parseCell(column, draft, locale)
    if (parsed.ok) onCommit(parsed.value)
    else onReject(draft)
    setDraft(null)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (isComposing(event)) return
    const { key } = event
    if (key === 'Escape' && (draft !== null || invalidText !== undefined)) {
      // 只放弃这一格的修改，不要连带关闭外层的 Sheet / Dialog
      event.preventDefault()
      event.stopPropagation()
      setDraft(null)
      onRevert()
    } else if (key === 'F2') {
      event.preventDefault()
      setDraft(text)
      event.currentTarget.setSelectionRange(text.length, text.length)
    } else if (column.type === 'date' && event.altKey && key === 'ArrowDown') {
      event.preventDefault()
      commit()
      setOpen(true)
    } else if (key === 'Enter') {
      // 末行回车焦点不动，不会触发 blur，这里主动提交
      commit()
    } else if (draft !== null) {
      const caret = key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End'
      const textHistory = (event.ctrlKey || event.metaKey) && /^[zy]$/i.test(key)
      if (caret || textHistory) event.stopPropagation()
    }
  }

  const value = getCell(row, column.key)
  const selected = column.type === 'date' && typeof value === 'string' && value ? new Date(`${value}T00:00:00`) : undefined

  return (
    <div className="editable-table__control">
      <input
        {...control}
        ref={input}
        value={text}
        data-editing={draft === null ? undefined : true}
        data-align={alignOf(column)}
        placeholder={column.placeholder}
        inputMode={column.type === 'number' ? 'decimal' : undefined}
        autoComplete="off"
        className="editable-table__input"
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => {
          if (draft === null) event.currentTarget.select()
        }}
        onMouseDown={(event) => {
          if (event.button !== 0) return
          if (document.activeElement === event.currentTarget) {
            // 已选中时再次点击：在原文上修改，光标落在点击处
            if (draft === null) setDraft(text)
          } else {
            event.preventDefault()
            event.currentTarget.focus()
          }
        }}
        onBlur={() => {
          // 切换窗口也会触发 blur，回来后应能继续编辑
          if (document.hasFocus()) commit()
        }}
        onKeyDown={onKeyDown}
      />
      {column.type === 'date' ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={<Button variant="ghost" size="icon-xs" tabIndex={-1} />}
            className="editable-table__calendar"
            data-active={active || undefined}
            aria-label={t('kit.editable.openCalendar', { column: column.header, row: position.row + 1 })}
          >
            <CalendarIcon />
          </PopoverTrigger>
          <PopoverContent className="date-picker__content" align="end" finalFocus={input}>
            <Calendar
              mode="single"
              selected={selected}
              defaultMonth={selected}
              locale={calendarLocale}
              onSelect={(date) => {
                // 再次点击已选日期会得到 undefined，视为保持不变
                if (date) onCommit(dayKey(date))
                setOpen(false)
              }}
            />
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  )
}
