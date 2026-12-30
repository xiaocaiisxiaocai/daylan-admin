/**
 * 远程选项的数据约定与状态判断（纯函数）
 * 请求与缓存见 hooks/use-remote-options.ts
 */

export type RemoteOption = {
  value: string
  label: string
  /** 辅助区分同名选项，如邮箱、编号 */
  description?: string
}

export type RemotePage = { items: RemoteOption[]; hasMore: boolean }

/** page 从 1 开始；query 已去掉首尾空白，为空时返回默认列表 */
export type LoadRemoteOptions = (params: { query: string; page: number }) => Promise<RemotePage>

/** 带上所属关键字：切换关键字时 SWR 会先返回上一次的数据，靠它分辨列表是否过期 */
export type TaggedPage = RemotePage & { query: string }

/** 合并各页并去重：翻页期间服务端新增了数据，后一页会重复出现前一页的末尾几条 */
export function mergeRemotePages(pages: readonly RemotePage[]): RemoteOption[] {
  const seen = new Map<string, RemoteOption>()
  for (const page of pages) for (const item of page.items) if (!seen.has(item.value)) seen.set(item.value, item)
  return [...seen.values()]
}

export type RemoteStatus = 'loading' | 'error' | 'empty' | 'ready'

/**
 * 列表当前应呈现的状态。
 * query 是输入框里的关键字，settled 是防抖后真正用于请求的关键字；两者不同说明用户还在输入。
 * 已有当前关键字的数据时，后续页失败不影响已加载的内容，仍然是 ready。
 */
export function remoteStatus({
  query,
  settled,
  pages,
  failed,
}: {
  query: string
  settled: string
  pages: readonly TaggedPage[] | undefined
  failed: boolean
}): RemoteStatus {
  if (query !== settled) return 'loading'
  if (pages?.[0]?.query === settled) return pages.some((page) => page.items.length > 0) ? 'ready' : 'empty'
  return failed ? 'error' : 'loading'
}
