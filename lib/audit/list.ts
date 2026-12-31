/** 操作日志的筛选与分页（纯函数，前后端共用） */
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, parseCsv, parsePositiveInt } from '@/lib/table/list-params'

import { AUDIT_ACTIONS, AUDIT_MAX_TARGETS, type AuditAction, type AuditEntry } from './schema'

/** 页面地址里的条件。日期是用户本地的日历日，由 auditApiSearch 换算成时刻再发给接口 */
export type AuditFilters = {
  page: number
  pageSize: number
  q: string
  action: AuditAction[]
  /** YYYY-MM-DD，含当天 */
  from: string | null
  to: string | null
}

export type AuditListParams = Pick<AuditFilters, 'page' | 'pageSize' | 'q' | 'action'> & {
  /** 时间戳，含 since，不含 until */
  since: number | null
  until: number | null
  /** 导出：忽略分页，返回全部匹配的记录 */
  all: boolean
}

export type AuditListResult = {
  items: AuditEntry[]
  total: number
  page: number
  pageSize: number
  /** 各类型的数量，统计时忽略类型筛选本身 */
  facets: { action: Record<string, number> }
}

const parseShared = (search: URLSearchParams) => ({
  page: parsePositiveInt(search.get('page'), 1),
  pageSize: parsePositiveInt(search.get('size'), DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
  q: (search.get('q') ?? '').trim().slice(0, 100),
  action: parseCsv(search.get('action'), AUDIT_ACTIONS),
})

/** 本地日历日的零点；格式不对或日期不存在（2 月 30 日）返回 null */
export function parseDay(text: string | null | undefined, offsetDays = 0): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text ?? '')
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  // 按日历加减而不是加 24 小时：夏令时切换的那天不是 24 小时
  return offsetDays ? new Date(year, month - 1, day + offsetDays) : date
}

export function formatDay(date: Date) {
  const pad = (value: number, length: number) => String(value).padStart(length, '0')
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`
}

export function parseAuditFilters(search: URLSearchParams): AuditFilters {
  const from = search.get('from')
  const to = search.get('to')
  return { ...parseShared(search), from: parseDay(from) ? from : null, to: parseDay(to) ? to : null }
}

export function auditApiSearch(filters: AuditFilters, { all = false } = {}): string {
  const search = new URLSearchParams()
  if (filters.page > 1 && !all) search.set('page', String(filters.page))
  if (filters.pageSize !== DEFAULT_PAGE_SIZE) search.set('size', String(filters.pageSize))
  if (filters.q) search.set('q', filters.q)
  if (filters.action.length) search.set('action', filters.action.join(','))
  const since = parseDay(filters.from)
  const until = parseDay(filters.to, 1)
  if (since) search.set('since', String(since.getTime()))
  if (until) search.set('until', String(until.getTime()))
  if (all) search.set('all', '1')
  return search.toString()
}

const parseTime = (text: string | null) => (text && /^\d{1,15}$/.test(text) ? Number(text) : null)

export function parseAuditListParams(search: URLSearchParams): AuditListParams {
  return { ...parseShared(search), since: parseTime(search.get('since')), until: parseTime(search.get('until')), all: search.get('all') === '1' }
}

/** entries 须已按从新到旧排列 */
export function queryAudit(entries: readonly AuditEntry[], params: AuditListParams): AuditListResult {
  const needle = params.q.toLowerCase()
  const inScope = entries.filter((entry) => {
    const at = Date.parse(entry.at)
    if (params.since !== null && at < params.since) return false
    if (params.until !== null && at >= params.until) return false
    return !needle || entry.targets.some(({ name, email }) => `${name} ${email}`.toLowerCase().includes(needle))
  })
  const matched = params.action.length ? inScope.filter((entry) => params.action.includes(entry.action)) : inScope

  const total = matched.length
  const pageSize = params.pageSize
  // 页码越界时回到最后一页，而不是返回空页
  const page = params.all ? 1 : Math.min(params.page, Math.max(1, Math.ceil(total / pageSize)))
  const items = params.all ? matched : matched.slice((page - 1) * pageSize, page * pageSize)

  const action: Record<string, number> = Object.fromEntries(AUDIT_ACTIONS.map((value) => [value, 0]))
  for (const entry of inScope) action[entry.action]++

  return {
    items: items.map((entry) => (entry.targets.length > AUDIT_MAX_TARGETS ? { ...entry, targets: entry.targets.slice(0, AUDIT_MAX_TARGETS) } : entry)),
    total,
    page,
    pageSize,
    facets: { action },
  }
}
