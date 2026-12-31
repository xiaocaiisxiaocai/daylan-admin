import { ApiError } from '@/lib/api-client'

/**
 * 上传队列（与界面无关）：排队、限制同时上传的数量、取消与重试。
 * 界面通过 hooks/use-upload-queue.ts 订阅；真正的传输由调用方提供，见 lib/upload/transport.ts。
 */

export type UploadStatus = 'queued' | 'uploading' | 'done' | 'failed' | 'canceled'

export type UploadItem<Result> = {
  id: string
  file: File
  status: UploadStatus
  /** 0–1。到 1 之后仍可能是 uploading：文件已发完，在等服务端处理 */
  progress: number
  result?: Result
  error?: unknown
  /** 失败后重试是否有意义；文件太大、类型不对时重试多少次都一样 */
  retryable: boolean
}

export type UploadFn<Result> = (file: File, options: { signal: AbortSignal; onProgress: (progress: number) => void }) => Promise<Result>

/** 断网、超时、限流、服务端出错可以重试；其余 4xx 说明请求本身有问题 */
export function isRetryable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true
  return error.status >= 500 || error.status === 408 || error.status === 429
}

/** 浏览器不提供文件路径，名称、大小、修改时间都相同就视为同一个文件 */
const sameFile = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified

export type UploadQueueStore<Result> = ReturnType<typeof createUploadQueue<Result>>

export function createUploadQueue<Result>({ upload: initialUpload, concurrency = 3 }: { upload: UploadFn<Result>; concurrency?: number }) {
  let upload = initialUpload
  let items: readonly UploadItem<Result>[] = []
  let nextId = 1
  const listeners = new Set<() => void>()
  /** 正在上传的文件。取消后立即移出，之后才返回的结果或进度一律忽略 */
  const running = new Map<string, AbortController>()

  const publish = (next: readonly UploadItem<Result>[]) => {
    items = next
    for (const listener of listeners) listener()
  }
  const patch = (id: string, change: Partial<UploadItem<Result>>) => publish(items.map((item) => (item.id === id ? { ...item, ...change } : item)))

  async function start({ id, file }: UploadItem<Result>) {
    const controller = new AbortController()
    running.set(id, controller)
    const active = () => running.get(id) === controller
    patch(id, { status: 'uploading', progress: 0, error: undefined })
    try {
      const result = await upload(file, {
        signal: controller.signal,
        onProgress: (progress) => {
          if (active()) patch(id, { progress: Math.min(Math.max(progress, 0), 1) })
        },
      })
      if (active()) patch(id, { status: 'done', progress: 1, result })
    } catch (error) {
      if (active()) patch(id, { status: 'failed', error, retryable: isRetryable(error) })
    }
    if (active()) running.delete(id)
    pump()
  }

  /** 有空位就按加入顺序开始下一个 */
  function pump() {
    while (running.size < concurrency) {
      const next = items.find((item) => item.status === 'queued')
      if (!next) return
      void start(next)
    }
  }

  function stop(id: string) {
    const controller = running.get(id)
    // 先移出再中止：abort 会同步触发失败回调，不能被当成上传失败
    running.delete(id)
    controller?.abort()
  }

  return {
    /** 更换上传函数，对之后开始（含重试）的文件生效 */
    setUpload(next: UploadFn<Result>) {
      upload = next
    },
    getItems: () => items,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },

    /** 已在列表中的文件跳过；超出 maxItems 的不加入 */
    add(files: readonly File[], maxItems = Number.POSITIVE_INFINITY) {
      const added: UploadItem<Result>[] = []
      let duplicates = 0
      let overflow = 0
      for (const file of files) {
        if ([...items, ...added].some((item) => sameFile(item.file, file))) duplicates++
        else if (items.length + added.length >= maxItems) overflow++
        else added.push({ id: String(nextId++), file, status: 'queued', progress: 0, retryable: true })
      }
      if (added.length) {
        publish([...items, ...added])
        pump()
      }
      return { added: added.length, duplicates, overflow }
    },

    /** 停止上传但保留在列表里，可以重新上传；已经结束的不受影响 */
    cancel(id: string) {
      const item = items.find((entry) => entry.id === id)
      if (item?.status !== 'queued' && item?.status !== 'uploading') return
      stop(id)
      patch(id, { status: 'canceled', progress: 0 })
      pump()
    },

    retry(id: string) {
      const item = items.find((entry) => entry.id === id)
      if (item?.status !== 'canceled' && !(item?.status === 'failed' && item.retryable)) return
      patch(id, { status: 'queued', progress: 0, error: undefined })
      pump()
    },

    retryFailed() {
      if (!items.some((item) => item.status === 'failed' && item.retryable)) return
      publish(items.map((item) => (item.status === 'failed' && item.retryable ? { ...item, status: 'queued', progress: 0, error: undefined } : item)))
      pump()
    },

    /** 从列表移除；正在上传的会先停止。已经传到服务端的文件不会被删除 */
    remove(id: string) {
      stop(id)
      publish(items.filter((item) => item.id !== id))
      pump()
    },

    /** 组件卸载时调用 */
    cancelAll() {
      if (!items.some((item) => item.status === 'queued' || item.status === 'uploading')) return
      for (const id of [...running.keys()]) stop(id)
      publish(items.map((item) => (item.status === 'queued' || item.status === 'uploading' ? { ...item, status: 'canceled', progress: 0 } : item)))
    },
  }
}
