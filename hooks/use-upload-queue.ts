'use client'

import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react'

import { createUploadQueue, type UploadFn } from '@/lib/upload/queue'

export type UploadQueueHandle<Result = unknown> = ReturnType<typeof useUploadQueue<Result>>

/**
 * 上传队列的状态与操作，交给 <UploadQueue queue={queue} /> 显示。
 * 表单里用 queue.pending 禁止提前提交，用 queue.results 取得已上传文件的返回值。
 * concurrency 只在首次渲染时生效；组件卸载时会取消未完成的上传。
 */
export function useUploadQueue<Result>(upload: UploadFn<Result>, { concurrency = 3 }: { concurrency?: number } = {}) {
  const [store] = useState(() => createUploadQueue<Result>({ upload, concurrency }))
  useLayoutEffect(() => store.setUpload(upload), [store, upload])
  const items = useSyncExternalStore(store.subscribe, store.getItems, store.getItems)
  useEffect(() => () => store.cancelAll(), [store])

  return useMemo(
    () => ({
      items,
      /** 还有文件在排队或上传 */
      pending: items.some(({ status }) => status === 'queued' || status === 'uploading'),
      results: items.flatMap(({ status, result }) => (status === 'done' ? [result as Result] : [])),
      add: store.add,
      cancel: store.cancel,
      retry: store.retry,
      retryFailed: store.retryFailed,
      remove: store.remove,
    }),
    [items, store],
  )
}
