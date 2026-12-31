/** message 仅用于日志与调试；展示给用户时用 lib/error-message.ts 的 errorMessageKey() */
export class ApiError extends Error {
  status: number
  details?: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

/** 保存时发现内容已被其他人修改：返回服务端的当前内容，其他错误返回 null */
export function conflictOf<T>(error: unknown): T | null {
  if (!(error instanceof ApiError) || error.status !== 412) return null
  return (error.details as { current?: T } | null)?.current ?? null
}

/** 会话失效 / 未登录：回到登录页，登录后再跳回当前页面（next 在服务端会再次校验） */
function redirectToLogin() {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/login')) return
  const next = window.location.pathname + window.location.search
  // 有意使用整页跳转：丢弃内存里的 SWR 缓存与组件状态，避免未登录时残留的旧数据继续显示
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?next=${encodeURIComponent(next)}`)
}

/** 所有请求共用：登录失效时回到登录页，其余错误抛出 ApiError */
export function readResponse<T>(status: number, body: unknown): T {
  if (status === 401) redirectToLogin()
  if (status < 200 || status > 299) {
    const message = (body as { message?: string } | null)?.message ?? `Request failed (${status})`
    throw new ApiError(message, status, body)
  }
  return body as T
}

async function parse<T>(res: Response): Promise<T> {
  return readResponse<T>(res.status, res.status === 204 ? null : await res.json().catch(() => null))
}

export function fetcher<T>(url: string): Promise<T> {
  return fetch(url, { headers: { Accept: 'application/json' } }).then((res) => parse<T>(res))
}

type Method = 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export function request<T>(url: string, method: Method, data?: unknown, headers?: Record<string, string>): Promise<T> {
  return fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: data === undefined ? undefined : JSON.stringify(data),
  }).then((res) => parse<T>(res))
}
