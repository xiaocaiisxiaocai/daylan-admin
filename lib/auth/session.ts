/**
 * 演示级访问控制：共享管理口令（ADMIN_TOKEN）
 * ------------------------------------------------------------------
 * 这是「部署前的最低防线」，不是完整的账号体系：持有口令的人等同于 admin，没有个人身份与审计。
 * 接入真实登录（如 Better Auth）时，只需替换本文件里的 getRole()，接口层的 requirePermission() 调用不变。
 *
 * 行为（由环境变量与 NODE_ENV 决定）：
 *  - 设置了 ADMIN_TOKEN        → 强制校验：请求必须带 `Authorization: Bearer <口令>` 或登录后的会话 Cookie；
 *  - 未设置且为开发 / 测试环境 → 放行（本地开发无需配置）；
 *  - 未设置且为生产环境        → 一律拒绝（503）。宁可不可用，也不要在忘记配置时把写接口裸露在公网。
 *
 * 只能在服务端使用（依赖 node:crypto）。
 */
import { createHash, timingSafeEqual } from 'node:crypto'

import { ForbiddenError, assertCan, type Permission } from './permissions'

export const SESSION_COOKIE = 'admin_session'
/** 会话有效期：12 小时 */
export const SESSION_MAX_AGE = 60 * 60 * 12

export type AuthMode = 'enforced' | 'open' | 'misconfigured'

function configuredToken() {
  return process.env.ADMIN_TOKEN?.trim() || null
}

export function getAuthMode(): AuthMode {
  if (configuredToken()) return 'enforced'
  return process.env.NODE_ENV === 'production' ? 'misconfigured' : 'open'
}

const sha256 = (value: string) => createHash('sha256').update(value).digest()

/** 常量时间比较：先各自取摘要使长度一致，再比较，避免通过响应耗时逐位猜出口令 */
function safeEqual(a: string, b: string) {
  return timingSafeEqual(sha256(a), sha256(b))
}

export function tokenMatches(candidate: string | null | undefined) {
  const expected = configuredToken()
  return Boolean(expected && candidate) && safeEqual(candidate as string, expected as string)
}

/** Cookie 里存口令的摘要而不是口令本身，即使 Cookie 外泄也不会暴露口令原文 */
export function sessionCookieValue(token: string) {
  return sha256(token).toString('hex')
}

function readCookie(request: Request, name: string) {
  const header = request.headers.get('cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index > 0 && part.slice(0, index).trim() === name) return part.slice(index + 1).trim()
  }
  return null
}

function bearerToken(request: Request) {
  const match = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') ?? '')
  return match ? (match[1] ?? '').trim() : null
}

/** 当前请求的角色；未通过认证返回 null */
export function getRole(request: Request): 'admin' | null {
  const mode = getAuthMode()
  if (mode === 'open') return 'admin'
  if (mode === 'misconfigured') return null

  const token = configuredToken() as string
  if (tokenMatches(bearerToken(request))) return 'admin'
  const cookie = readCookie(request, SESSION_COOKIE)
  if (cookie && safeEqual(cookie, sessionCookieValue(token))) return 'admin'
  return null
}

/**
 * 接口入口调用：通过返回 null，否则返回应直接返回给客户端的响应。
 *   const denied = requirePermission(request, 'users:create')
 *   if (denied) return denied
 */
export function requirePermission(request: Request, permission: Permission): Response | null {
  if (getAuthMode() === 'misconfigured') {
    return Response.json({ message: 'Authentication is not configured' }, { status: 503 })
  }
  const role = getRole(request)
  if (!role) return Response.json({ message: 'Unauthorized' }, { status: 401 })
  try {
    assertCan(role, permission)
  } catch (error) {
    if (error instanceof ForbiddenError) return Response.json({ message: 'Forbidden' }, { status: 403 })
    throw error
  }
  return null
}
