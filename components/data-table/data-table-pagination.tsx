'use client'

import type { Table } from '@tanstack/react-table'
import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from 'lucide-react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const PAGE_SIZES = [10, 20, 50]

export function DataTablePagination<TData>({ table }: { table: Table<TData> }) {
  const { t } = useI18n()
  const { pageIndex, pageSize } = table.getState().pagination
  const pageCount = Math.max(1, table.getPageCount())

  return (
    <nav className="data-table__footer" aria-label={t('table.pageOf', { page: pageIndex + 1, total: pageCount })}>
      <p className="data-table__summary">{t('table.total', { total: table.getRowCount() })}</p>
      <div className="data-table__pager">
        <div className="data-table__page-size">
          <span>{t('table.rowsPerPage')}</span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => table.setPageSize(Number(value))}
            items={PAGE_SIZES.map((size) => ({ value: String(size), label: String(size) }))}
          >
            <SelectTrigger size="sm" aria-label={t('table.rowsPerPage')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <span className="data-table__page-indicator">{t('table.pageOf', { page: pageIndex + 1, total: pageCount })}</span>
        <div className="data-table__page-buttons">
          <Button variant="outline" size="icon-sm" aria-label={t('table.first')} disabled={!table.getCanPreviousPage()} onClick={() => table.setPageIndex(0)}>
            <ChevronsLeftIcon />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t('table.prev')} disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
            <ChevronLeftIcon />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t('table.next')} disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
            <ChevronRightIcon />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t('table.last')} disabled={!table.getCanNextPage()} onClick={() => table.setPageIndex(pageCount - 1)}>
            <ChevronsRightIcon />
          </Button>
        </div>
      </div>
    </nav>
  )
}
