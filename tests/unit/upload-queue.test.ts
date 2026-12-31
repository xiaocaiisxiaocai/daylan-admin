import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/api-client'
import { createUploadQueue, isRetryable, type UploadFn } from '@/lib/upload/queue'

const file = (name: string, content = 'x') => new File([content], name, { lastModified: 1 })
/** 等 Promise 回调执行完 */
const flush = () => new Promise((resolve) => setTimeout(resolve))

/** 每次上传都由测试决定何时成功、失败 */
function setup(concurrency = 2) {
  const calls: { name: string; signal: AbortSignal; progress: (value: number) => void; resolve: (value: string) => void; reject: (error: unknown) => void }[] = []
  const upload: UploadFn<string> = (target, { signal, onProgress }) =>
    new Promise((resolve, reject) => {
      calls.push({ name: target.name, signal, progress: onProgress, resolve, reject })
      signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
    })
  const queue = createUploadQueue<string>({ upload, concurrency })
  const statuses = () => queue.getItems().map(({ file: { name }, status }) => `${name}:${status}`)
  const id = (name: string) => queue.getItems().find((item) => item.file.name === name)!.id
  return { queue, calls, statuses, id }
}

describe('createUploadQueue', () => {
  it('同时上传的数量不超过上限，完成一个再按顺序开始下一个', async () => {
    const { queue, calls, statuses } = setup()
    queue.add([file('a'), file('b'), file('c'), file('d')])
    expect(statuses()).toEqual(['a:uploading', 'b:uploading', 'c:queued', 'd:queued'])
    calls[1].resolve('B')
    await flush()
    expect(statuses()).toEqual(['a:uploading', 'b:done', 'c:uploading', 'd:queued'])
    expect(queue.getItems()[1]).toMatchObject({ result: 'B', progress: 1 })
    expect(calls.map(({ name }) => name)).toEqual(['a', 'b', 'c'])
  })

  it('一个失败不影响其他文件，并让出位置', async () => {
    const { queue, calls, statuses } = setup(1)
    queue.add([file('a'), file('b')])
    calls[0].reject(new TypeError('offline'))
    await flush()
    expect(statuses()).toEqual(['a:failed', 'b:uploading'])
  })

  it('取消会中止请求；之后到达的进度和结果都被忽略', async () => {
    const { queue, calls, statuses, id } = setup(1)
    queue.add([file('a'), file('b'), file('c')])
    calls[0].progress(0.5)
    expect(queue.getItems()[0].progress).toBe(0.5)
    queue.cancel(id('a'))
    expect(calls[0].signal.aborted).toBe(true)
    calls[0].progress(0.9)
    calls[0].resolve('late')
    await flush()
    expect(queue.getItems()[0]).toMatchObject({ status: 'canceled', progress: 0 })
    // 排队中的文件取消后不会开始
    queue.cancel(id('c'))
    calls[1].resolve('B')
    await flush()
    expect(statuses()).toEqual(['a:canceled', 'b:done', 'c:canceled'])
    expect(calls).toHaveLength(2)
  })

  it('取消后立即重新上传：旧请求的失败不会影响新请求', async () => {
    const { queue, calls, statuses, id } = setup(1)
    queue.add([file('a')])
    queue.cancel(id('a'))
    queue.retry(id('a'))
    await flush()
    expect(statuses()).toEqual(['a:uploading'])
    calls[1].resolve('A')
    await flush()
    expect(statuses()).toEqual(['a:done'])
    // 已完成的不能再取消或重试
    queue.cancel(id('a'))
    queue.retry(id('a'))
    expect(statuses()).toEqual(['a:done'])
    expect(calls).toHaveLength(2)
  })

  it('只重试可以重试的失败', async () => {
    const { queue, calls, statuses, id } = setup(3)
    queue.add([file('offline'), file('huge'), file('busy')])
    calls[0].reject(new TypeError('offline'))
    calls[1].reject(new ApiError('too large', 413))
    calls[2].reject(new ApiError('busy', 503))
    await flush()
    queue.retry(id('huge'))
    expect(statuses()).toEqual(['offline:failed', 'huge:failed', 'busy:failed'])
    queue.retryFailed()
    expect(statuses()).toEqual(['offline:uploading', 'huge:failed', 'busy:uploading'])
    expect(queue.getItems()[0].error).toBeUndefined()
  })

  it('移除正在上传的文件会中止请求，并开始下一个', async () => {
    const { queue, calls, statuses, id } = setup(1)
    queue.add([file('a'), file('b')])
    queue.remove(id('a'))
    expect(calls[0].signal.aborted).toBe(true)
    await flush()
    expect(statuses()).toEqual(['b:uploading'])
  })

  it('跳过重复的文件，超出上限的不加入', () => {
    const { queue, statuses } = setup(1)
    expect(queue.add([file('a'), file('a'), file('b')], 3)).toEqual({ added: 2, duplicates: 1, overflow: 0 })
    // 同名但内容不同是另一个文件
    expect(queue.add([file('a', 'longer'), file('c')], 3)).toEqual({ added: 1, duplicates: 0, overflow: 1 })
    expect(statuses()).toHaveLength(3)
  })

  it('卸载时全部取消，不再开始新的上传', async () => {
    const { queue, calls, statuses } = setup(1)
    queue.add([file('a'), file('b')])
    queue.cancelAll()
    await flush()
    expect(calls).toHaveLength(1)
    expect(calls[0].signal.aborted).toBe(true)
    expect(statuses()).toEqual(['a:canceled', 'b:canceled'])
  })

  it('没有变化时不通知订阅者，列表引用也不变', () => {
    const { queue } = setup()
    const listener = vi.fn()
    const unsubscribe = queue.subscribe(listener)
    const before = queue.getItems()
    queue.add([])
    queue.cancel('missing')
    queue.retry('missing')
    queue.retryFailed()
    queue.cancelAll()
    expect(listener).not.toHaveBeenCalled()
    expect(queue.getItems()).toBe(before)
    unsubscribe()
    queue.add([file('a')])
    expect(listener).not.toHaveBeenCalled()
  })
})

it('isRetryable：断网、超时、限流、服务端出错可重试，其余 4xx 不行', () => {
  expect([0, 408, 429, 500, 503].map((status) => isRetryable(status ? new ApiError('', status) : new TypeError()))).toEqual([true, true, true, true, true])
  expect([400, 401, 403, 413, 415].map((status) => isRetryable(new ApiError('', status)))).toEqual([false, false, false, false, false])
})
