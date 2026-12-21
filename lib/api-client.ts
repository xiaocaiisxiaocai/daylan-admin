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

/** 会话失效 / 未登录：回到登录页，登录后再跳回当前页面（next 在服务端会再次校验） */
function redirectToLogin() {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/login')) return
  const next = window.location.pathname + window.location.search
  // 有意使用整页跳转：丢弃内存里的 SWR 缓存与组件状态，避免未登录时残留的旧数据继续显示
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?next=${encodeURIComponent(next)}`)
}

async function parse<T>(res: Response): Promise<T> {
  const body = res.status === 204 ? null : await res.json().catch(() => null)
  if (res.status === 401) redirectToLogin()
  if (!res.ok) {
    const message = (body as { message?: string } | null)?.message ?? `请求失败（${res.status}）`
    throw new ApiError(message, res.status, body)
  }
  return body as T
}

export function fetcher<T>(url: string): Promise<T> {
  return fetch(url, { headers: { Accept: 'application/json' } }).then((res) => parse<T>(res))
}

type Method = 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export function request<T>(url: string, method: Method, data?: unknown): Promise<T> {
  return fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
  }).then((res) => parse<T>(res))
}

export function getErrorMessage(error: unknown, fallback = '操作失败，请稍后重试') {
  if (error instanceof Error && error.message) return error.message
  return fallback
}
