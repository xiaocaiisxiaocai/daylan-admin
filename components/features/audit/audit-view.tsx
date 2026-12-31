'use client'

import { RotateCwIcon, ScrollTextIcon } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'

import { DateRangePicker } from '@/components/common/date-picker'
import { PageHeader } from '@/components/common/page-header'
import { DataTable, type ServerSideConfig } from '@/components/data-table/data-table'
import { DataTableFacetedFilter } from '@/components/data-table/data-table-faceted-filter'
import { TableSearch } from '@/components/data-table/data-table-parts'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { fetchAllAudit, useAuditList } from '@/hooks/use-audit'
import { useUrlState } from '@/hooks/use-url-state'
import { formatDay, parseAuditFilters, parseDay } from '@/lib/audit/list'
import { AUDIT_ACTIONS, AUDIT_MAX_ENTRIES, type AuditEntry } from '@/lib/audit/schema'
import { DEFAULT_PAGE_SIZE } from '@/lib/table/list-params'
import { emptyQuery } from '@/lib/table/query'

import { getAuditColumns } from './audit-columns'
import { AuditDetailDialog } from './audit-detail-dialog'

const noop = () => undefined

export function AuditView() {
  const { t, locale } = useI18n()
  const { searchParams, update } = useUrlState()
  const filters = useMemo(() => parseAuditFilters(searchParams), [searchParams])
  const list = useAuditList(filters)
  const [detail, setDetail] = useState<{ entry: AuditEntry | null; open: boolean }>({ entry: null, open: false })

  const openDetail = useCallback((entry: AuditEntry) => setDetail({ entry, open: true }), [])
  const columns = useMemo(() => getAuditColumns({ t, locale, onOpen: openDetail }), [t, locale, openDetail])

  const from = parseDay(filters.from) ?? undefined
  const range = from ? { from, to: parseDay(filters.to) ?? undefined } : undefined
  const hasFilters = Boolean(filters.q || filters.action.length || filters.from || filters.to)
  // 重置时重建搜索框，丢弃还没提交的输入，否则防抖到点后又会把它搜出来
  const [searchKey, setSearchKey] = useState(0)
  const resetFilters = () => {
    setSearchKey((key) => key + 1)
    update({ q: null, action: null, from: null, to: null })
  }

  const serverSide = useMemo<ServerSideConfig<AuditEntry>>(
    () => ({
      total: list.data?.total ?? 0,
      pagination: { pageIndex: (list.data?.page ?? filters.page) - 1, pageSize: filters.pageSize },
      onPaginationChange: ({ pageIndex, pageSize }) =>
        update({
          page: pageSize === filters.pageSize && pageIndex > 0 ? String(pageIndex + 1) : null,
          size: pageSize === DEFAULT_PAGE_SIZE ? null : String(pageSize),
        }),
      sorting: [],
      onSortingChange: noop,
      query: emptyQuery,
      onQueryChange: noop,
      fetchAll: () => fetchAllAudit(filters),
    }),
    [list.data?.page, list.data?.total, filters, update],
  )

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('nav.groups.system')}
        title={t('audit.title')}
        description={t('audit.description', { max: AUDIT_MAX_ENTRIES })}
        actions={
          <Button variant="outline" focusableWhenDisabled disabled={list.isValidating} onClick={() => void list.mutate()}>
            <RotateCwIcon data-icon="inline-start" />
            {t('common.refresh')}
          </Button>
        }
      />

      <DataTable
        tableId="audit"
        exportName={t('audit.title')}
        columns={columns}
        data={list.data?.items}
        getRowId={(entry) => String(entry.id)}
        serverSide={serverSide}
        isLoading={list.isLoading && !list.data}
        isValidating={list.isValidating}
        error={list.error}
        onRetry={() => list.mutate()}
        globalFilter={filters.q}
        onGlobalFilterChange={(updater) => {
          const next = typeof updater === 'function' ? updater(filters.q) : updater
          update({ q: next || null })
        }}
        onResetFilters={hasFilters ? resetFilters : undefined}
        toolbar={(table) => (
          <div className="data-table__filters">
            <TableSearch key={searchKey} value={filters.q} onChange={(value) => table.setGlobalFilter(value)} placeholder={t('audit.searchPlaceholder')} />
            <DataTableFacetedFilter
              title={t('audit.fields.action')}
              clearLabel={t('common.clear')}
              value={filters.action}
              onChange={(value) => update({ action: value.join(',') || null })}
              options={AUDIT_ACTIONS.map((action) => ({
                value: action,
                label: t(`audit.actions.${action}`),
                count: list.data?.facets.action[action] ?? 0,
              }))}
            />
            <DateRangePicker
              presets
              placeholder={t('audit.anyTime')}
              value={range}
              onChange={(next) =>
                // 只点了一天时按这一天筛选，与按钮上显示的一致
                update({ from: next?.from ? formatDay(next.from) : null, to: next?.from ? formatDay(next.to ?? next.from) : null })
              }
            />
            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                {t('common.reset')}
              </Button>
            ) : null}
          </div>
        )}
        emptyState={
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ScrollTextIcon />
              </EmptyMedia>
              <EmptyTitle>{t('audit.emptyTitle')}</EmptyTitle>
              <EmptyDescription>{t('audit.emptyDesc')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
      />

      <AuditDetailDialog entry={detail.entry} open={detail.open} onOpenChange={(open) => setDetail((current) => ({ ...current, open }))} />
    </div>
  )
}
