import { useEffect, useMemo, useState } from 'react'
import useSWRInfinite from 'swr/infinite'

import { mergeRemotePages, remoteStatus, type LoadRemoteOptions, type RemoteOption, type TaggedPage } from '@/lib/inputs/remote'

const DEBOUNCE_MS = 250
const NO_OPTIONS: RemoteOption[] = []

function useDebounced(value: string) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [value])
  return debounced
}

/**
 * 按关键字分页加载选项。
 * 每个关键字是独立的 SWR 键：先发后到的旧响应只会写进它自己的缓存，不会盖住新结果；搜过的关键字再次输入时立即显示。
 */
export function useRemoteOptions({
  source,
  load,
  query: input,
  enabled,
}: {
  /** 缓存标识。不同数据源、不同附加筛选条件（如只看某部门）必须使用不同的值 */
  source: string
  load: LoadRemoteOptions
  query: string
  /** 弹层打开时才请求 */
  enabled: boolean
}) {
  const query = input.trim()
  const debounced = useDebounced(query)
  // 清空关键字不用等，直接回到默认列表
  const settled = query ? debounced : ''

  const { data, error, isValidating, size, setSize, mutate } = useSWRInfinite<TaggedPage>(
    (index: number, previous: TaggedPage | null) => (!enabled || (previous && !previous.hasMore) ? null : ['remote-options', source, settled, index + 1]),
    async ([, , keyword, page]: [string, string, string, number]) => ({ ...(await load({ query: keyword, page })), query: keyword }),
    // 失败后由用户点重试：无权限、参数错误这类失败自动重试没有意义
    { keepPreviousData: true, shouldRetryOnError: false },
  )

  const status = remoteStatus({ query, settled, pages: data, failed: Boolean(error) && !isValidating })
  const merged = useMemo(() => mergeRemotePages(data ?? []), [data])
  const current = status === 'ready'
  const loadingMore = current && isValidating && size > (data?.length ?? 0)

  return {
    status,
    /** 只包含当前关键字的结果。加载中必须为空：Base UI 会等列表从空变为有内容时再高亮第一项，回车才能选对 */
    items: current ? merged : NO_OPTIONS,
    /** 加载中时上一次的结果，只作灰色占位，避免弹层忽高忽低 */
    placeholders: status === 'loading' ? merged : NO_OPTIONS,
    error: status === 'error' || current ? (isValidating ? undefined : (error as unknown)) : undefined,
    hasMore: current && Boolean(data?.at(-1)?.hasMore),
    loadingMore,
    loadMore: () => void setSize((data?.length ?? 0) + 1),
    retry: () => void mutate(),
  }
}
