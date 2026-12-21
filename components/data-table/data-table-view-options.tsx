'use client'

import type { Table } from '@tanstack/react-table'
import { ArrowDownIcon, ArrowUpIcon, DownloadIcon, RotateCcwIcon, Settings2Icon } from 'lucide-react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import type { DataTableDensity } from './types'
import { columnLabel } from './use-table-copy'

/**
 * 视图设置：显示哪些列、列顺序、行高、导出 CSV、恢复默认。
 * 列宽在表头直接拖拽调整；所有设置按表格 ID 记忆。
 */
export function DataTableViewOptions<TData>({
  table,
  density,
  onDensityChange,
  onExport,
  onReset,
}: {
  table: Table<TData>
  density: DataTableDensity
  onDensityChange: (density: DataTableDensity) => void
  onExport: () => void
  onReset: () => void
}) {
  const { t } = useI18n()
  const columns = table.getAllLeafColumns().filter((column) => !column.columnDef.meta?.utility)
  const ids = columns.map((column) => column.id)

  const move = (id: string, offset: -1 | 1) => {
    const order = table.getState().columnOrder.length
      ? [...table.getState().columnOrder]
      : table.getAllLeafColumns().map((column) => column.id)
    const from = order.indexOf(id)
    const dataPositions = order.map((columnId, index) => (ids.includes(columnId) ? index : -1)).filter((i) => i >= 0)
    const slot = dataPositions.indexOf(from) + offset
    const to = dataPositions[slot]
    if (from < 0 || to === undefined) return
    ;[order[from], order[to]] = [order[to] as string, order[from] as string]
    table.setColumnOrder(order)
  }

  const ordered = [...columns].sort((a, b) => a.getIndex() - b.getIndex())

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        <Settings2Icon data-icon="inline-start" />
        {t('table.view')}
      </PopoverTrigger>
      <PopoverContent align="end" className="view-options">
        <header className="view-options__header">
          <h2 className="view-options__title">{t('table.viewTitle')}</h2>
          <p className="view-options__hint">{t('table.columnsHint')}</p>
        </header>

        <ul className="view-options__columns">
          {ordered.map((column, index) => {
            const id = `view-col-${column.id}`
            const label = columnLabel(column)
            return (
              <li key={column.id} className="view-options__column">
                <Checkbox
                  id={id}
                  checked={column.getIsVisible()}
                  disabled={!column.getCanHide()}
                  onCheckedChange={(value) => column.toggleVisibility(Boolean(value))}
                />
                <Label htmlFor={id} className="view-options__label">
                  {label}
                </Label>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={index === 0}
                  aria-label={`${t('table.moveUp')}：${label}`}
                  onClick={() => move(column.id, -1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={index === ordered.length - 1}
                  aria-label={`${t('table.moveDown')}：${label}`}
                  onClick={() => move(column.id, 1)}
                >
                  <ArrowDownIcon />
                </Button>
              </li>
            )
          })}
        </ul>

        <Separator />

        <div className="view-options__row">
          <span className="view-options__row-label">{t('table.density')}</span>
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[density]}
            onValueChange={(next) => next[0] && onDensityChange(next[0] as DataTableDensity)}
            aria-label={t('table.density')}
          >
            <ToggleGroupItem value="comfortable">{t('table.densities.comfortable')}</ToggleGroupItem>
            <ToggleGroupItem value="compact">{t('table.densities.compact')}</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <Separator />

        <div className="view-options__actions">
          <Button variant="outline" size="sm" onClick={onExport} title={t('table.exportHint')}>
            <DownloadIcon data-icon="inline-start" />
            {t('table.exportCsv')}
          </Button>
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcwIcon data-icon="inline-start" />
            {t('table.resetView')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
