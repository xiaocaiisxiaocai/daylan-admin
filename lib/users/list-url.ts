import { serializeQuery, serializeSort } from '@/lib/table/list-params'

import type { UserListParams, UserListResult } from './list'

export type { UserListResult }

/**
 * 把列表状态序列化为查询串：页面 URL 与 /api/users 使用同一套参数名，
 * 因此页面链接可以直接分享，刷新后还原到同一页、同一排序、同一组筛选。
 * 默认值不写入，保持 URL 干净。
 */
export function buildUserListSearch(
  params: Pick<UserListParams, 'page' | 'pageSize' | 'sort' | 'q' | 'role' | 'status' | 'query'>,
  extra: { all?: boolean; tz?: boolean } = {},
) {
  const search = new URLSearchParams()
  if (params.page > 1) search.set('page', String(params.page))
  if (params.pageSize !== 10) search.set('size', String(params.pageSize))
  const isDefaultSort = params.sort.id === 'createdAt' && params.sort.desc
  if (!isDefaultSort) search.set('sort', serializeSort(params.sort) ?? '')
  if (params.q) search.set('q', params.q)
  if (params.role.length) search.set('role', params.role.join(','))
  if (params.status.length) search.set('status', params.status.join(','))
  const f = serializeQuery(params.query)
  if (f) search.set('f', f)
  if (extra.all) search.set('all', '1')
  // 日期条件按用户本地日历日计算，服务端需要知道时区
  if (extra.tz) search.set('tz', String(new Date().getTimezoneOffset()))
  return search.toString()
}
