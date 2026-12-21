/**
 * 用户列表的筛选 / 排序 / 分页（纯函数，无 I/O）
 * ------------------------------------------------------------------
 * 接入数据库后，这里的每一步都对应一个 SQL 子句：
 *   q / role / status / f → WHERE，sort → ORDER BY，page / pageSize → LIMIT / OFFSET，
 *   facets → GROUP BY。参数解析与校验保持不变，只需替换 queryUsers 的实现。
 */
import {
  DEFAULT_PAGE_SIZE,
  MAX_EXPORT_ROWS,
  MAX_PAGE_SIZE,
  parseCsv,
  parsePositiveInt,
  parseQuery,
  parseSort,
  parseTzOffset,
  type SortState,
} from '@/lib/table/list-params'
import { applyQuery, type Query, type QueryField } from '@/lib/table/query'

import { USER_ROLES, USER_STATUSES, type User, type UserRole, type UserStatus } from './schema'

export const USER_SORT_FIELDS = ['name', 'role', 'department', 'status', 'lastActiveAt', 'createdAt'] as const

export type UserListParams = {
  page: number
  pageSize: number
  sort: SortState
  q: string
  role: UserRole[]
  status: UserStatus[]
  query: Query
  tzOffsetMinutes?: number
  /** 导出：忽略分页，返回全部匹配行（有上限） */
  all: boolean
}

export type UserListResult = {
  items: User[]
  total: number
  page: number
  pageSize: number
  /** 各分面的计数：统计时忽略该分面自身的筛选，这样勾选一项后其余选项仍显示各自的数量 */
  facets: { role: Record<string, number>; status: Record<string, number> }
}

const DEFAULT_SORT: SortState = { id: 'createdAt', desc: true }

export function parseUserListParams(search: URLSearchParams): UserListParams {
  return {
    page: parsePositiveInt(search.get('page'), 1),
    pageSize: parsePositiveInt(search.get('size'), DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE),
    sort: parseSort(search.get('sort'), USER_SORT_FIELDS) ?? DEFAULT_SORT,
    q: (search.get('q') ?? '').trim().slice(0, 100),
    role: parseCsv(search.get('role'), USER_ROLES),
    status: parseCsv(search.get('status'), USER_STATUSES),
    query: parseQuery(search.get('f')),
    tzOffsetMinutes: parseTzOffset(search.get('tz')),
    all: search.get('all') === '1',
  }
}

/** 服务端字段定义，id 与前端列定义的 meta.filter 字段一一对应 */
export const userQueryFields: QueryField<User>[] = [
  { id: 'name', label: 'name', type: 'text', getValue: (u) => u.name },
  { id: 'email', label: 'email', type: 'text', getValue: (u) => u.email },
  { id: 'phone', label: 'phone', type: 'text', getValue: (u) => u.phone },
  { id: 'role', label: 'role', type: 'enum', getValue: (u) => u.role },
  { id: 'department', label: 'department', type: 'enum', getValue: (u) => u.department },
  { id: 'status', label: 'status', type: 'enum', getValue: (u) => u.status },
  { id: 'lastActiveAt', label: 'lastActiveAt', type: 'date', getValue: (u) => u.lastActiveAt },
  { id: 'createdAt', label: 'createdAt', type: 'date', getValue: (u) => u.createdAt },
]

const collator = new Intl.Collator('zh-CN')

function compare(a: User, b: User, sort: SortState) {
  const left = a[sort.id as keyof User]
  const right = b[sort.id as keyof User]
  // 空值始终排最后，不随升降序翻转
  const leftEmpty = left === null || left === undefined || left === ''
  const rightEmpty = right === null || right === undefined || right === ''
  if (leftEmpty || rightEmpty) {
    if (leftEmpty && rightEmpty) return a.id.localeCompare(b.id)
    return leftEmpty ? 1 : -1
  }
  const order = collator.compare(String(left), String(right))
  const result = sort.desc ? -order : order
  // 次级排序键保证分页稳定：相同排序值的行在翻页时不会重复或漏掉
  return result || a.id.localeCompare(b.id)
}

function filterRows(users: User[], params: UserListParams, skip?: 'role' | 'status') {
  const needle = params.q.toLowerCase()
  let rows = users.filter((user) => {
    if (needle && !`${user.name} ${user.email} ${user.phone ?? ''}`.toLowerCase().includes(needle)) return false
    if (skip !== 'role' && params.role.length && !params.role.includes(user.role)) return false
    if (skip !== 'status' && params.status.length && !params.status.includes(user.status)) return false
    return true
  })
  rows = applyQuery(rows, params.query, userQueryFields, { tzOffsetMinutes: params.tzOffsetMinutes })
  return rows
}

function countBy<T extends string>(rows: User[], key: 'role' | 'status', values: readonly T[]) {
  const counts = Object.fromEntries(values.map((value) => [value, 0])) as Record<string, number>
  for (const row of rows) counts[row[key]] = (counts[row[key]] ?? 0) + 1
  return counts
}

export function queryUsers(users: User[], params: UserListParams): UserListResult {
  const matched = filterRows(users, params).sort((a, b) => compare(a, b, params.sort))
  const total = matched.length

  const pageSize = params.all ? Math.min(total, MAX_EXPORT_ROWS) || 1 : params.pageSize
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  // 页码越界（例如筛选后结果变少）时回到最后一页，而不是返回空页
  const page = params.all ? 1 : Math.min(params.page, pageCount)
  const items = matched.slice((page - 1) * pageSize, page * pageSize)

  return {
    items,
    total,
    page,
    pageSize: params.all ? pageSize : params.pageSize,
    facets: {
      role: countBy(filterRows(users, params, 'role'), 'role', USER_ROLES),
      status: countBy(filterRows(users, params, 'status'), 'status', USER_STATUSES),
    },
  }
}
