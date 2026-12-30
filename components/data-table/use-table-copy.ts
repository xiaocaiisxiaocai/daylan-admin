'use client'

import type { Column, Row, Table } from '@tanstack/react-table'
import { useCallback } from 'react'
import { toast } from 'sonner'

import { useI18n } from '@/components/providers/preferences-provider'
import { copyText, downloadCsv, toDelimited } from '@/lib/table/clipboard'
import { toastError } from '@/lib/toast'

/** total 是符合条件的总行数。服务端对一次取回的行数有上限，rows 可能比 total 少，此时要告诉用户 */
export type FetchAllResult<TData> = { rows: TData[]; total: number }

/** 复制 / 导出只包含「数据列」：可见、且不是勾选框或操作列 */
export function dataColumns<TData>(table: Table<TData>) {
  return table.getVisibleLeafColumns().filter((column) => !column.columnDef.meta?.utility)
}

export function columnLabel<TData>(column: Column<TData, unknown>) {
  const { meta, header } = column.columnDef
  return meta?.label ?? (typeof header === 'string' ? header : column.id)
}

/** 数据不完整必须让用户看到，不自动消失 */
const PARTIAL = { duration: Number.POSITIVE_INFINITY }

function valueToText(value: unknown) {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/** 单元格文本：优先使用列定义的 copy()，否则把原始值转为字符串 */
export function cellText<TData>(row: Row<TData>, column: Column<TData, unknown>) {
  const copy = column.columnDef.meta?.copy
  return copy ? copy(row.original) : valueToText(row.getValue(column.id))
}

/** 同上，但直接基于原始数据（服务端模式下取回的全部匹配行没有对应的 Row 对象） */
export function dataText<TData>(item: TData, column: Column<TData, unknown>) {
  const copy = column.columnDef.meta?.copy
  return copy ? copy(item) : valueToText(column.accessorFn?.(item, 0))
}

/**
 * @param fetchAll 服务端模式：按当前筛选取回全部匹配行。不传则使用表格本地的筛选结果（客户端模式）
 */
export function useTableCopy<TData>(table: Table<TData>, exportName = 'export', fetchAll?: () => Promise<FetchAllResult<TData>>) {
  const { t } = useI18n()

  const write = useCallback(
    async (text: string, message: string) => {
      try {
        await copyText(text)
        toast.success(message)
      } catch {
        toastError(t('table.copyFailed'))
      }
    },
    [t],
  )

  const rowsToMatrix = useCallback(
    (rows: Row<TData>[], withHeader = true) => {
      const columns = dataColumns(table)
      const body = rows.map((row) => columns.map((column) => cellText(row, column)))
      return withHeader ? [columns.map(columnLabel), ...body] : body
    },
    [table],
  )

  const itemsToMatrix = useCallback(
    (items: TData[]) => {
      const columns = dataColumns(table)
      return [columns.map(columnLabel), ...items.map((item) => columns.map((column) => dataText(item, column)))]
    },
    [table],
  )

  const copyRows = useCallback(
    (rows: Row<TData>[]) => write(toDelimited(rowsToMatrix(rows)), t('table.copied', { count: rows.length })),
    [rowsToMatrix, t, write],
  )

  const copyRowJson = useCallback(
    (row: Row<TData>) => write(JSON.stringify(row.original, null, 2), t('table.copiedCell')),
    [t, write],
  )

  const copyCell = useCallback(
    (row: Row<TData>, column: Column<TData, unknown>) => write(cellText(row, column), t('table.copiedCell')),
    [t, write],
  )

  /** 复制整列：当前筛选 + 排序后的全部行（不只当前页） */
  const copyColumn = useCallback(
    async (column: Column<TData, unknown>) => {
      let values: string[]
      let total: number
      try {
        const all = await fetchAll?.()
        values = all
          ? all.rows.map((item) => dataText(item, column))
          : table.getPrePaginationRowModel().rows.map((row) => cellText(row, column))
        total = all?.total ?? values.length
      } catch {
        toastError(t('table.loadFailed'))
        return
      }
      await write(values.join('\n'), t('table.copiedColumn', { name: columnLabel(column), count: values.length }))
      if (total > values.length) toast.warning(t('table.partial', { count: values.length, total }), PARTIAL)
    },
    [fetchAll, t, table, write],
  )

  const exportCsv = useCallback(async () => {
    let matrix: string[][]
    let total: number
    try {
      const all = await fetchAll?.()
      matrix = all ? itemsToMatrix(all.rows) : rowsToMatrix(table.getPrePaginationRowModel().rows)
      total = all?.total ?? matrix.length - 1
    } catch {
      toastError(t('table.loadFailed'))
      return
    }
    downloadCsv(exportName, matrix)
    const count = matrix.length - 1
    if (total > count) toast.warning(t('table.partial', { count, total }), PARTIAL)
    else toast.success(t('table.exported', { count }))
  }, [exportName, fetchAll, itemsToMatrix, rowsToMatrix, t, table])

  return { copyRows, copyRowJson, copyCell, copyColumn, exportCsv }
}
