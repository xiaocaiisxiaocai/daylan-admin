'use client'

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnSizingState,
  type OnChangeFn,
  type PaginationState,
  type Row,
  type RowSelectionState,
  type SortingState,
  type Table as TanstackTable,
  type Updater,
  type VisibilityState,
} from '@tanstack/react-table'
import { AlertCircleIcon, BracesIcon, ClipboardCopyIcon, CopyIcon, InboxIcon, RotateCwIcon, RowsIcon } from 'lucide-react'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { errorMessageKey } from '@/lib/error-message'
import { serializeQuery } from '@/lib/table/list-params'
import { applyQuery, emptyQuery, type Query, type QueryField } from '@/lib/table/query'
import { cn } from '@/lib/utils'

import { ColumnResizer, DataTableColumnHeader } from './data-table-column-header'
import { DataTablePagination } from './data-table-pagination'
import { DataTableQueryBuilder, DataTableQueryChips } from './data-table-query-builder'
import { DataTableViewOptions } from './data-table-view-options'
import './types'
import { columnLabel, useTableCopy, type FetchAllResult } from './use-table-copy'
import { useTableView } from './use-table-view'

/**
 * 服务端模式：分页、排序、高级筛选由接口完成，表格只负责展示与交互。
 * 所有状态受控（通常来自 URL），因此刷新、前进后退、分享链接都能还原。
 */
export type ServerSideConfig<TData> = {
  /** 筛选后的总行数（不是当前页行数） */
  total: number
  pagination: PaginationState
  onPaginationChange: (pagination: PaginationState) => void
  sorting: SortingState
  onSortingChange: (sorting: SortingState) => void
  /** 已生效的高级筛选（来自 URL）；用户编辑过程中的半成品条件只保存在表格内部 */
  query: Query
  onQueryChange: (query: Query) => void
  /** 按当前筛选取回全部匹配行，用于「导出 CSV」与「复制整列」 */
  fetchAll: () => Promise<FetchAllResult<TData>>
}

type DataTableProps<TData> = {
  serverSide?: ServerSideConfig<TData>
  /** 表格唯一标识：用于记忆列显示/顺序/列宽/行高/常用筛选 */
  tableId: string
  columns: ColumnDef<TData, unknown>[]
  data: TData[] | undefined
  getRowId: (row: TData) => string
  /** 首次加载：显示骨架屏 */
  isLoading?: boolean
  /** 后台刷新：保留旧数据，顶部显示进度条 */
  isValidating?: boolean
  /** 加载失败：已有数据时保留表格内容并显示提示条，没有数据时整表显示错误 */
  error?: unknown
  onRetry?: () => void
  /** 工具栏左侧的业务筛选区（搜索、快捷筛选）；右侧的「高级筛选 / 视图」由表格内置 */
  toolbar?: (table: TanstackTable<TData>) => React.ReactNode
  /** 勾选行后出现的批量操作（「复制所选」已内置） */
  bulkActions?: (rows: TData[], clear: () => void) => React.ReactNode
  /** 无任何数据时（非筛选结果为空）的空状态 */
  emptyState?: React.ReactNode
  globalFilter?: string
  onGlobalFilterChange?: OnChangeFn<string>
  columnFilters?: ColumnFiltersState
  onColumnFiltersChange?: OnChangeFn<ColumnFiltersState>
  initialSorting?: SortingState
  initialVisibility?: VisibilityState
  pageSize?: number
  /** 筛选结果为空时的"清空筛选" */
  onResetFilters?: () => void
  /** 不对应可见列、但需要参与高级筛选的字段（例如邮箱） */
  extraQueryFields?: QueryField<TData>[]
  /** 导出 CSV 的文件名 */
  exportName?: string
}

const resolve = <T,>(updater: Updater<T>, current: T): T =>
  typeof updater === 'function' ? (updater as (old: T) => T)(current) : updater

/** 默认值必须是同一个引用：写成 `= []` 时每次渲染都是新数组，筛选结果随之重算，表格会不停重置页码直到页面卡死 */
const NO_FIELDS: never[] = []

/** 从列定义生成高级筛选字段：声明了 meta.filter 的列自动可筛选 */
function useQueryFields<TData>(columns: ColumnDef<TData, unknown>[], extra: QueryField<TData>[] = NO_FIELDS) {
  return useMemo(() => {
    const fromColumns = columns.flatMap((def): QueryField<TData>[] => {
      const filter = def.meta?.filter
      const key = 'accessorKey' in def ? String(def.accessorKey) : undefined
      const id = def.id ?? key
      if (!filter || !id) return []
      const accessorFn = 'accessorFn' in def ? def.accessorFn : undefined
      return [
        {
          id,
          label: def.meta?.label ?? id,
          type: filter.type,
          options: filter.options,
          getValue: (row) =>
            accessorFn ? accessorFn(row, 0) : key ? (row as Record<string, unknown>)[key] : undefined,
        },
      ]
    })
    return [...fromColumns, ...extra]
  }, [columns, extra])
}

export function DataTable<TData>({
  tableId,
  columns,
  data,
  getRowId,
  isLoading,
  isValidating,
  error,
  onRetry,
  toolbar,
  bulkActions,
  emptyState,
  globalFilter,
  onGlobalFilterChange,
  columnFilters,
  onColumnFiltersChange,
  initialSorting = [],
  initialVisibility = {},
  pageSize = 10,
  onResetFilters,
  extraQueryFields,
  exportName,
  serverSide,
}: DataTableProps<TData>) {
  const { t } = useI18n()
  const { view, update: updateView, reset: resetView } = useTableView(tableId)
  const [sorting, setSorting] = useState<SortingState>(initialSorting)
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize })
  const [query, setQuery] = useState<Query>(serverSide?.query ?? emptyQuery)
  // 拖拽过程中的列宽只保存在内存，松手后再写入本机存储，避免每一帧都写 localStorage
  const [liveSizing, setLiveSizing] = useState<ColumnSizingState | null>(null)
  const [contextColumnId, setContextColumnId] = useState<string | null>(null)

  // 只有一份数据都没有时才整表显示错误；刷新失败时保留已有的行，另用提示条说明
  const loadFailed = Boolean(error) && data === undefined

  const queryFields = useQueryFields(columns, extraQueryFields)
  const filteredData = useMemo(
    () => (serverSide ? (data ?? []) : applyQuery(data ?? [], query, queryFields)),
    [data, query, queryFields, serverSide],
  )

  // 服务端模式下，高级筛选与 URL 双向同步：
  // 本地编辑 → 防抖 300ms 后写入 URL（避免每敲一个字就请求一次）；URL 变化（后退、分享链接）→ 回填本地。
  // 只比较「已填完整」的条件，半成品条件不会触发请求，也不会被 URL 回填冲掉。
  const committedSignature = serverSide ? (serializeQuery(serverSide.query) ?? '') : ''
  const localSignature = serverSide ? (serializeQuery(query) ?? '') : ''
  const onQueryChange = serverSide?.onQueryChange
  const committedQuery = serverSide?.query
  // 最后一次由本表格推送到 URL 的值。URL 更新有延迟，用户此时可能已经继续输入；
  // 只有 URL 值不是我们自己推的（后退、打开分享链接）才回填，否则会把新输入覆盖成旧值。
  const pushedSignature = useRef(committedSignature)
  useEffect(() => {
    if (!onQueryChange || localSignature === committedSignature) return
    const timer = setTimeout(() => {
      pushedSignature.current = localSignature
      onQueryChange(query)
    }, 300)
    return () => clearTimeout(timer)
    // query 本身随 localSignature 变化而变化，无需重复依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSignature, committedSignature, onQueryChange])
  useEffect(() => {
    if (!committedQuery || committedSignature === pushedSignature.current) return
    pushedSignature.current = committedSignature
    setQuery(committedQuery)
    // 仅在 URL 侧的筛选变化时回填
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [committedSignature])

  const columnVisibility = view.visibility ?? initialVisibility
  const columnOrder = view.order ?? []
  const columnSizing = liveSizing ?? view.sizing ?? {}
  const density = view.density ?? 'comfortable'

  const table = useReactTable({
    data: filteredData,
    columns,
    getRowId,
    defaultColumn: { size: 160, minSize: 72, maxSize: 640 },
    columnResizeMode: 'onChange',
    enableColumnResizing: true,
    // 服务端模式：行数据已经是「筛选 + 排序 + 分页」之后的当前页，表格不再二次处理
    manualPagination: Boolean(serverSide),
    manualSorting: Boolean(serverSide),
    manualFiltering: Boolean(serverSide),
    enableMultiSort: !serverSide,
    rowCount: serverSide?.total,
    state: {
      sorting: serverSide?.sorting ?? sorting,
      columnVisibility,
      columnOrder,
      columnSizing,
      rowSelection,
      pagination: serverSide?.pagination ?? pagination,
      globalFilter,
      columnFilters,
    },
    onSortingChange: serverSide
      ? (updater) => serverSide.onSortingChange(resolve(updater, serverSide.sorting))
      : setSorting,
    onColumnVisibilityChange: (updater) => updateView((current) => ({ visibility: resolve(updater, current.visibility ?? initialVisibility) })),
    onColumnOrderChange: (updater) => updateView((current) => ({ order: resolve(updater, current.order ?? []) })),
    onColumnSizingChange: (updater) => setLiveSizing((current) => resolve(updater, current ?? view.sizing ?? {})),
    onRowSelectionChange: setRowSelection,
    onPaginationChange: serverSide
      ? (updater) => serverSide.onPaginationChange(resolve(updater, serverSide.pagination))
      : // 值没变就保持原引用：调用方每次渲染都传入新的 columns 或 extraQueryFields 时，也不会因为重置页码而无限渲染
        (updater) =>
          setPagination((current) => {
            const next = resolve(updater, current)
            return next.pageIndex === current.pageIndex && next.pageSize === current.pageSize ? current : next
          }),
    onGlobalFilterChange,
    onColumnFiltersChange,
    // 全局搜索匹配行对象中所有字符串字段（含未展示为列的字段，如邮箱）
    globalFilterFn: (row, _columnId, value: string) => {
      const search = value.trim().toLowerCase()
      if (!search) return true
      return Object.values(row.original as Record<string, unknown>).some(
        (field) => typeof field === 'string' && field.toLowerCase().includes(search),
      )
    },
    // 服务端模式的页码由 URL 决定，筛选变化时由调用方把页码重置为 1
    autoResetPageIndex: !serverSide,
    enableRowSelection: true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  const isResizing = Boolean(table.getState().columnSizingInfo.isResizingColumn)
  useEffect(() => {
    if (liveSizing && !isResizing) {
      updateView({ sizing: liveSizing })
      setLiveSizing(null)
    }
  }, [isResizing, liveSizing, updateView])

  const copy = useTableCopy(table, exportName ?? tableId, serverSide?.fetchAll)
  const selectedRows = table.getSelectedRowModel().rows
  const leafColumns = table.getVisibleLeafColumns()
  const colSpan = leafColumns.length + 1
  const filtersActive = Boolean(globalFilter) || Boolean(columnFilters?.length) || Boolean(localSignature)
  // 服务端模式下「没有数据」与「筛选后没有结果」要区分：前者显示引导空状态，后者显示「清空筛选」
  const hasData = serverSide ? serverSide.total > 0 || filtersActive : (data?.length ?? 0) > 0
  const rows = table.getRowModel().rows
  const matchedCount = serverSide ? serverSide.total : table.getPrePaginationRowModel().rows.length

  // 服务端模式下翻页 / 排序 / 筛选后，当前页之外的勾选项已不可见也无法操作，直接清空避免误批量删除
  const selectionScope = serverSide
    ? `${serverSide.pagination.pageIndex}|${serverSide.pagination.pageSize}|${JSON.stringify(serverSide.sorting)}|${committedSignature}|${globalFilter ?? ''}|${JSON.stringify(columnFilters ?? [])}`
    : ''
  useEffect(() => {
    if (selectionScope) setRowSelection({})
  }, [selectionScope])

  // 固定列：从左到右累加宽度作为 sticky 的 left 偏移
  const stickyOffsets = useMemo(() => {
    const offsets = new Map<string, number>()
    let left = 0
    for (const column of leafColumns) {
      if (!column.columnDef.meta?.sticky) break
      offsets.set(column.id, left)
      left += column.getSize()
    }
    return offsets
  }, [leafColumns, columnSizing]) // eslint-disable-line react-hooks/exhaustive-deps
  const lastSticky = [...stickyOffsets.keys()].at(-1)

  // 剩余宽度由 filler 列吸收；末尾是操作列时 filler 放在它前面，让操作按钮始终贴右
  const lastColumn = leafColumns.at(-1)
  const fillerBeforeId =
    lastColumn?.columnDef.meta?.utility && !lastColumn.columnDef.meta.sticky ? lastColumn.id : null
  function withFiller<T>(items: T[], getId: (item: T) => string, render: (item: T) => React.ReactNode, filler: React.ReactNode) {
    const nodes = items.map((item) => (
      <Fragment key={getId(item)}>
        {getId(item) === fillerBeforeId ? filler : null}
        {render(item)}
      </Fragment>
    ))
    return fillerBeforeId ? nodes : [...nodes, <Fragment key="__filler">{filler}</Fragment>]
  }

  const cellProps = (columnId: string, size: number, className?: string) => {
    const left = stickyOffsets.get(columnId)
    return {
      className: cn(className, left !== undefined && 'data-table__cell--sticky'),
      'data-sticky-edge': columnId === lastSticky || undefined,
      style: { width: size, left },
    }
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const mod = event.metaKey || event.ctrlKey
    if (!mod || event.key.toLowerCase() !== 'c' || !selectedRows.length) return
    // 用户正在选中文字时保留浏览器默认复制
    if (window.getSelection()?.toString()) return
    event.preventDefault()
    void copy.copyRows(selectedRows)
  }

  return (
    <div className="data-table" data-density={density}>
      <div className="data-table__toolbar">
        <div className="data-table__toolbar-main">{toolbar?.(table)}</div>
        <div className="data-table__actions">
          {queryFields.length ? (
            <DataTableQueryBuilder
              fields={queryFields}
              query={query}
              onChange={setQuery}
              matchedCount={matchedCount}
              savedQueries={view.savedQueries ?? []}
              onSavedQueriesChange={(savedQueries) => updateView({ savedQueries })}
            />
          ) : null}
          <DataTableViewOptions
            table={table}
            density={density}
            onDensityChange={(next) => updateView({ density: next })}
            onExport={copy.exportCsv}
            onReset={() => {
              resetView()
              setLiveSizing(null)
              toast.success(t('table.viewReset'))
            }}
          />
        </div>
      </div>

      <DataTableQueryChips fields={queryFields} query={query} onChange={setQuery} />

      {selectedRows.length > 0 ? (
        <div className="data-table__bulk" role="region" aria-label={t('table.selected', { count: selectedRows.length })}>
          <span className="tabular">{t('table.selected', { count: selectedRows.length })}</span>
          <div className="data-table__bulk-actions">
            <Button variant="outline" size="sm" onClick={() => void copy.copyRows(selectedRows)}>
              <CopyIcon data-icon="inline-start" />
              {t('table.copySelected', { count: selectedRows.length })}
            </Button>
            {bulkActions?.(
              selectedRows.map((row) => row.original),
              () => table.resetRowSelection(),
            )}
            <Button variant="ghost" size="sm" onClick={() => table.resetRowSelection()}>
              {t('table.clearSelection')}
            </Button>
          </div>
        </div>
      ) : null}

      {error && !loadFailed && !isLoading ? (
        <div className="data-table__stale" role="alert">
          <AlertCircleIcon aria-hidden="true" />
          <p>
            {t(errorMessageKey(error))} {t('table.staleHint')}
          </p>
          {onRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry} disabled={isValidating}>
              <RotateCwIcon data-icon="inline-start" />
              {t('common.retry')}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div
        className="data-table__frame"
        data-validating={Boolean(isValidating && !isLoading)}
        data-resizing={isResizing || undefined}
        aria-busy={isLoading || isValidating}
        onKeyDown={onKeyDown}
      >
        <div className="data-table__progress" aria-hidden="true" />
        <Table className="data-table__table" style={{ width: table.getTotalSize() }}>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="data-table__head-row">
                {withFiller(group.headers, (header) => header.column.id, (header) => {
                  const { meta } = header.column.columnDef
                  const sorted = header.column.getIsSorted()
                  return (
                    <TableHead
                      {...cellProps(header.column.id, header.getSize(), cn('data-table__head', meta?.className))}
                      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                    >
                      {header.isPlaceholder ? null : meta?.utility ? (
                        flexRender(header.column.columnDef.header, header.getContext())
                      ) : (
                        <DataTableColumnHeader header={header} onCopyColumn={() => void copy.copyColumn(header.column)} />
                      )}
                      <ColumnResizer header={header} table={table} />
                    </TableHead>
                  )
                }, <TableHead className="data-table__filler" aria-hidden="true" />)}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                  {withFiller(
                    leafColumns,
                    (column) => column.id,
                    () => (
                      <TableCell>
                        <Skeleton className="data-table__skeleton" />
                      </TableCell>
                    ),
                    <TableCell className="data-table__filler" />,
                  )}
                </TableRow>
              ))
            ) : loadFailed ? (
              <TableRow>
                <TableCell colSpan={colSpan} className="data-table__empty">
                  <Empty>
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <AlertCircleIcon />
                      </EmptyMedia>
                      <EmptyTitle>{t('table.loadFailed')}</EmptyTitle>
                      <EmptyDescription>{t(errorMessageKey(error))}</EmptyDescription>
                    </EmptyHeader>
                    {onRetry ? (
                      <EmptyContent>
                        <Button variant="outline" onClick={onRetry}>
                          <RotateCwIcon data-icon="inline-start" />
                          {t('common.retry')}
                        </Button>
                      </EmptyContent>
                    ) : null}
                  </Empty>
                </TableCell>
              </TableRow>
            ) : rows.length ? (
              rows.map((row) => (
                <ContextMenu key={row.id}>
                  <ContextMenuTrigger
                    render={
                      <TableRow
                        data-state={row.getIsSelected() ? 'selected' : undefined}
                        className="data-table__row"
                      />
                    }
                  >
                    {withFiller(
                      row.getVisibleCells(),
                      (cell) => cell.column.id,
                      (cell) => (
                        <TableCell
                          {...cellProps(cell.column.id, cell.column.getSize(), cell.column.columnDef.meta?.className)}
                          onContextMenu={() => setContextColumnId(cell.column.id)}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ),
                      <TableCell className="data-table__filler" />,
                    )}
                  </ContextMenuTrigger>
                  <RowContextMenu
                    row={row}
                    table={table}
                    columnId={contextColumnId}
                    selectedCount={selectedRows.length}
                    copy={copy}
                    selectedRows={selectedRows}
                  />
                </ContextMenu>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={colSpan} className="data-table__empty">
                  {!hasData && emptyState ? (
                    emptyState
                  ) : (
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <InboxIcon />
                        </EmptyMedia>
                        <EmptyTitle>{t('table.noResults')}</EmptyTitle>
                        <EmptyDescription>{t('table.noResultsDesc')}</EmptyDescription>
                      </EmptyHeader>
                      {onResetFilters || query.conditions.length ? (
                        <EmptyContent>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setQuery(emptyQuery)
                              onResetFilters?.()
                            }}
                          >
                            {t('table.clearFilters')}
                          </Button>
                        </EmptyContent>
                      ) : null}
                    </Empty>
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {!isLoading && !loadFailed && hasData ? <DataTablePagination table={table} /> : null}
    </div>
  )
}

/** 行右键菜单（触屏长按同样可唤起） */
function RowContextMenu<TData>({
  row,
  table,
  columnId,
  selectedCount,
  selectedRows,
  copy,
}: {
  row: Row<TData>
  table: TanstackTable<TData>
  columnId: string | null
  selectedCount: number
  selectedRows: Row<TData>[]
  copy: ReturnType<typeof useTableCopy<TData>>
}) {
  const { t } = useI18n()
  const column = columnId ? table.getColumn(columnId) : undefined
  const dataColumn = column && !column.columnDef.meta?.utility ? column : undefined
  const includesRow = row.getIsSelected() && selectedCount > 1

  return (
    <ContextMenuContent className="data-table__context">
      <ContextMenuGroup>
        {dataColumn ? (
          <ContextMenuItem onClick={() => void copy.copyCell(row, dataColumn)}>
            <ClipboardCopyIcon />
            {t('table.copyCell')}
          </ContextMenuItem>
        ) : null}
        <ContextMenuItem onClick={() => void copy.copyRows([row])}>
          <RowsIcon />
          {t('table.copyRow')}
        </ContextMenuItem>
        {includesRow ? (
          <ContextMenuItem onClick={() => void copy.copyRows(selectedRows)}>
            <CopyIcon />
            {t('table.copySelected', { count: selectedCount })}
          </ContextMenuItem>
        ) : null}
        <ContextMenuItem onClick={() => void copy.copyRowJson(row)}>
          <BracesIcon />
          {t('table.copyRowJson')}
        </ContextMenuItem>
      </ContextMenuGroup>
      {dataColumn ? (
        <>
          <ContextMenuSeparator />
          <ContextMenuGroup>
            <ContextMenuItem onClick={() => void copy.copyColumn(dataColumn)}>
              <CopyIcon />
              <span className="data-table__context-label">
                {t('table.copyColumn')}
                <span className="data-table__context-hint">{columnLabel(dataColumn)}</span>
              </span>
            </ContextMenuItem>
          </ContextMenuGroup>
        </>
      ) : null}
    </ContextMenuContent>
  )
}
