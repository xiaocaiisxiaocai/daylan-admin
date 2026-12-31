'use client'

import type { Header, Table } from '@tanstack/react-table'
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ChevronDownIcon, CopyIcon, EyeOffIcon, XIcon } from 'lucide-react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { columnLabel } from './use-table-copy'

const RESIZE_STEP = 16

/**
 * 数据列列头：点击弹出列菜单（升序 / 降序 / 取消排序 / 复制本列 / 隐藏此列）。
 * 菜单比「点击循环排序」更可预期，也给复制、隐藏等列级操作一个统一入口。
 */
export function DataTableColumnHeader<TData>({
  header,
  onCopyColumn,
}: {
  header: Header<TData, unknown>
  onCopyColumn: () => void
}) {
  const { t } = useI18n()
  const { column } = header
  const title = columnLabel(column)
  const sorted = column.getIsSorted()
  // 不能排序的列仍有菜单（复制、隐藏），但不能显示排序箭头，否则用户会以为可以排序
  const idleIcon = column.getCanSort() ? ArrowUpDownIcon : ChevronDownIcon
  const HeadIcon = sorted === 'asc' ? ArrowUpIcon : sorted === 'desc' ? ArrowDownIcon : idleIcon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="data-table__head-button"
            data-sorted={Boolean(sorted)}
            aria-label={t('table.columnMenu', { name: title })}
          />
        }
      >
        <span className="data-table__head-label">{title}</span>
        <HeadIcon data-icon="inline-end" className="data-table__head-icon" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="data-table__head-menu">
        {column.getCanSort() ? (
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => column.toggleSorting(false)}>
              <ArrowUpIcon />
              {t('table.sortAsc')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => column.toggleSorting(true)}>
              <ArrowDownIcon />
              {t('table.sortDesc')}
            </DropdownMenuItem>
            {sorted ? (
              <DropdownMenuItem onClick={() => column.clearSorting()}>
                <XIcon />
                {t('table.clearSort')}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
        ) : null}
        {column.getCanSort() ? <DropdownMenuSeparator /> : null}
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onCopyColumn}>
            <CopyIcon />
            {t('table.copyColumn')}
          </DropdownMenuItem>
          {column.getCanHide() ? (
            <DropdownMenuItem onClick={() => column.toggleVisibility(false)}>
              <EyeOffIcon />
              {t('table.hideColumn')}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * 列宽拖拽手柄：鼠标 / 触屏拖动，双击恢复默认宽度，
 * 获得焦点后可用 ← → 键调整（键盘与读屏用户同样可用）。
 */
export function ColumnResizer<TData>({ header, table }: { header: Header<TData, unknown>; table: Table<TData> }) {
  const { t } = useI18n()
  const { column } = header
  if (!column.getCanResize()) return null

  const resizeBy = (delta: number) => {
    const min = column.columnDef.minSize ?? 60
    const max = column.columnDef.maxSize ?? 800
    const next = Math.min(max, Math.max(min, column.getSize() + delta))
    table.setColumnSizing((current) => ({ ...current, [column.id]: next }))
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t('table.resizeColumn', { name: columnLabel(column) })}
      aria-valuenow={column.getSize()}
      aria-valuemin={column.columnDef.minSize ?? 60}
      aria-valuemax={column.columnDef.maxSize ?? 800}
      tabIndex={0}
      className="data-table__resizer"
      data-resizing={column.getIsResizing()}
      onMouseDown={header.getResizeHandler()}
      onTouchStart={header.getResizeHandler()}
      onDoubleClick={() => column.resetSize()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault()
          resizeBy(-RESIZE_STEP)
        } else if (event.key === 'ArrowRight') {
          event.preventDefault()
          resizeBy(RESIZE_STEP)
        } else if (event.key === 'Enter') {
          column.resetSize()
        }
      }}
    />
  )
}
