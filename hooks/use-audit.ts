'use client'

import useSWR from 'swr'

import { fetcher } from '@/lib/api-client'
import { auditApiSearch, type AuditFilters, type AuditListResult } from '@/lib/audit/list'

const BASE = '/api/audit'
const url = (search: string) => (search ? `${BASE}?${search}` : BASE)

export function useAuditList(filters: AuditFilters) {
  return useSWR<AuditListResult>(url(auditApiSearch(filters)), fetcher, { keepPreviousData: true })
}

/** 导出 / 复制整列：按当前筛选取回全部记录 */
export function fetchAllAudit(filters: AuditFilters) {
  return fetcher<AuditListResult>(url(auditApiSearch(filters, { all: true }))).then(({ items, total }) => ({ rows: items, total }))
}
