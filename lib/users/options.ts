import { fetcher } from '@/lib/api-client'
import type { LoadRemoteOptions } from '@/lib/inputs/remote'

import { buildUserListSearch, type UserListResult } from './list-url'

const PAGE_SIZE = 20

/** 供 RemoteSelect 选择用户：按姓名、邮箱、电话搜索 */
export const loadUserOptions: LoadRemoteOptions = async ({ query, page }) => {
  const search = buildUserListSearch({
    page,
    pageSize: PAGE_SIZE,
    sort: { id: 'name', desc: false },
    q: query,
    role: [],
    status: [],
    query: { combinator: 'and', conditions: [] },
  })
  const { items, total } = await fetcher<UserListResult>(`/api/users?${search}`)
  return {
    items: items.map(({ id, name, email }) => ({ value: id, label: name, description: email })),
    hasMore: page * PAGE_SIZE < total,
  }
}
