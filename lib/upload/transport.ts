import { readResponse } from '@/lib/api-client'

import type { UploadFn } from './queue'

/**
 * 把文件作为请求体直接发给接口，返回可交给 useUploadQueue 的上传函数。
 * 用 XMLHttpRequest 而不是 fetch：浏览器的 fetch 无法得到上传进度。
 * 错误与其他接口一致（ApiError；断网是 TypeError），可以直接用 errorMessageKey() 翻译。
 */
export function createFileUploader<Result>(url: string): UploadFn<Result> {
  return (file, { signal, onProgress }) =>
    new Promise<Result>((resolve, reject) => {
      const aborted = () => new DOMException('Upload aborted', 'AbortError')
      if (signal.aborted) return reject(aborted())
      const xhr = new XMLHttpRequest()
      const abort = () => xhr.abort()
      signal.addEventListener('abort', abort, { once: true })

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total)
      }
      xhr.onload = () => {
        let body: unknown = null
        try {
          body = xhr.responseText ? JSON.parse(xhr.responseText) : null
        } catch {
          // 网关返回的 HTML 错误页，按状态码处理
        }
        try {
          resolve(readResponse<Result>(xhr.status, body))
        } catch (error) {
          reject(error)
        }
      }
      xhr.onerror = () => reject(new TypeError('Network error'))
      xhr.onabort = () => reject(aborted())
      xhr.onloadend = () => signal.removeEventListener('abort', abort)

      xhr.open('POST', url)
      xhr.setRequestHeader('Accept', 'application/json')
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
      // 请求头只能是 ASCII，中文文件名需要编码；不放进网址，避免写进访问日志
      xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name))
      xhr.send(file)
    })
}
