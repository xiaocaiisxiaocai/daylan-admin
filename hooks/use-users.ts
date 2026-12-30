'use client'

import useSWR, { useSWRConfig } from 'swr'

import { ApiError, fetcher, request } from '@/lib/api-client'
import type { ImportIssue, ImportRecord } from '@/lib/import/rows'
import type { UserListParams } from '@/lib/users/list'
import { buildUserListSearch, type UserListResult } from '@/lib/users/list-url'
import type { User, UserInput } from '@/lib/users/schema'
import { ifMatch } from '@/lib/versioning'

const BASE = '/api/users'

/** 列表缓存键：同一组筛选 / 排序 / 分页命中同一份缓存，翻回上一页是瞬时的 */
function listKey(params: UserListParams) {
  const search = buildUserListSearch(params, { tz: true })
  return search ? `${BASE}?${search}` : BASE
}

/** 服务端分页列表：切页 / 排序 / 筛选时保留上一份数据，避免整表闪成骨架屏 */
export function useUserList(params: UserListParams) {
  return useSWR<UserListResult>(listKey(params), fetcher, { keepPreviousData: true })
}

/** 导出 / 复制整列：按当前筛选取回全部匹配行（上限由服务端控制） */
export function fetchAllUsers(params: UserListParams) {
  const search = buildUserListSearch(params, { all: true, tz: true })
  return fetcher<UserListResult>(`${BASE}?${search}`).then(({ items, total }) => ({ rows: items, total }))
}

/**
 * 增删改：写入成功后让所有列表缓存失效并重新请求。
 * 服务端分页下，新增 / 删除会改变各页的成员与总数，前端无法正确地做本地乐观更新。
 */
export function useUserActions() {
  const { mutate } = useSWRConfig()
  const revalidate = () => mutate((key) => typeof key === 'string' && key.startsWith(BASE))

  return {
    async create(input: UserInput) {
      const user = await request<User>(BASE, 'POST', input)
      await revalidate()
      return user
    },
    /** version 是打开表单时看到的版本；期间被其他人改过会得到 412，见 conflictOf() */
    async update(id: string, input: UserInput, version: number) {
      const user = await request<User>(`${BASE}/${id}`, 'PATCH', input, ifMatch(version))
      await revalidate()
      return user
    },
    async remove(ids: string[]) {
      await request(BASE, 'DELETE', { ids })
      await revalidate()
    },
    /** 批量导入：全部成功返回空数组；有问题时一条都不会写入，返回逐行原因。dryRun 只检查不写入 */
    async importMany(rows: ImportRecord[], { dryRun = false } = {}): Promise<ImportIssue[]> {
      try {
        const { issues } = await request<{ issues: ImportIssue[] }>(`${BASE}/import`, 'POST', { rows, dryRun })
        if (!dryRun) await revalidate()
        return issues
      } catch (error) {
        const issues = error instanceof ApiError && error.status === 422 ? (error.details as { issues?: ImportIssue[] } | null)?.issues : undefined
        if (issues?.length) return issues
        throw error
      }
    },
    /** 撤销删除：按原数据重新创建（演示用，真实后端建议提供软删除 / 恢复接口） */
    async restore(users: User[]) {
      for (const user of users) {
        const { id: _id, createdAt: _c, lastActiveAt: _l, version: _v, ...input } = user
        await request<User>(BASE, 'POST', input)
      }
      await revalidate()
    },
  }
}
