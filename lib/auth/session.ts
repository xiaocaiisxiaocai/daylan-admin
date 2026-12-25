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
 * 会话 Cookie 是「过期时间.会话编号.签名」，签名密钥就是口令：
 *  - 过期时间由服务端校验，不依赖浏览器是否按时删除 Cookie；
 *  - 不需要会话存储，多实例 / Serverless 下也能验证；更换 ADMIN_TOKEN 会让所有会话立即失效；
 *  - 退出登录的会话编号记入注销名单。名单在当前实例的内存里，重启或多实例时不共享，
 *    需要严格注销时把 `revoked` 换成 Redis。
 *
 * 只能在服务端使用（依赖 node:crypto）。
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

import type { UserRole } from '@/lib/users/schema'

import { ForbiddenError, assertCan, type Permission } from './permissions'

export const SESSION_COOKIE = 'admin_session'
/** 会话有效期：12 小时 */
export const SESSION_MAX_AGE = 60 * 60 * 12

export const DEVICE_COOKIE = 'admin_device'
export const DEVICE_MAX_AGE = 60 * 60 * 24 * 180

/** 接口传入 Request，页面传入 { headers: await headers() } */
export type HeadersCarrier = { headers: Pick<Headers, 'get'> }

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

/** 用口令签名；purpose 区分用途，避免把一种 Cookie 的签名拿去冒充另一种 */
function sign(purpose: 'session' | 'device', payload: string, secret: string) {
  return createHmac('sha256', secret).update(`${purpose}:${payload}`).digest('base64url')
}

const newId = () => randomBytes(16).toString('base64url')

const globalStore = globalThis as unknown as { __revokedSessions?: Map<string, number> }
/** 已注销但尚未过期的会话：编号 → 过期时间。只有持有有效会话的人才能写入，不会被匿名请求撑大 */
const revoked: Map<string, number> = (globalStore.__revokedSessions ??= new Map())

/** 签发新会话；未配置口令时返回 null */
export function createSessionCookie(now = Date.now()) {
  const secret = configuredToken()
  if (!secret) return null
  const payload = `${now + SESSION_MAX_AGE * 1000}.${newId()}`
  return `${payload}.${sign('session', payload, secret)}`
}

function verifySession(cookie: string | null, now = Date.now()) {
  const secret = configuredToken()
  const [expires, id, signature, ...rest] = cookie?.split('.') ?? []
  if (!secret || !expires || !id || !signature || rest.length) return null
  if (!safeEqual(signature, sign('session', `${expires}.${id}`, secret))) return null
  const expiresAt = Number(expires)
  if (!(expiresAt > now) || revoked.has(id)) return null
  return { id, expiresAt }
}

/** 退出登录：让当前会话在服务端失效，之后即使 Cookie 被复制走也不能再用 */
export function revokeSession(request: HeadersCarrier, now = Date.now()) {
  const session = verifySession(readCookie(request, SESSION_COOKIE), now)
  if (!session) return
  for (const [id, expiresAt] of revoked) if (expiresAt <= now) revoked.delete(id)
  revoked.set(session.id, session.expiresAt)
}

/**
 * 设备 Cookie：登录成功过的浏览器会得到一个，只用来区分登录限流的额度，不代表已登录。
 * 没有可信代理时所有访客共用一个登录额度，任何人都能把它刷满；有了它，已知设备不受影响。
 */
export function createDeviceCookie() {
  const secret = configuredToken()
  if (!secret) return null
  const id = newId()
  return `${id}.${sign('device', id, secret)}`
}

export function getDeviceId(request: HeadersCarrier) {
  const secret = configuredToken()
  const [id, signature, ...rest] = readCookie(request, DEVICE_COOKIE)?.split('.') ?? []
  if (!secret || !id || !signature || rest.length) return null
  return safeEqual(signature, sign('device', id, secret)) ? id : null
}

function readCookie(request: HeadersCarrier, name: string) {
  const header = request.headers.get('cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index > 0 && part.slice(0, index).trim() === name) return part.slice(index + 1).trim()
  }
  return null
}

function bearerToken(request: HeadersCarrier) {
  const match = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') ?? '')
  return match ? (match[1] ?? '').trim() : null
}

/** 当前请求的角色；未通过认证返回 null */
export function getRole(request: HeadersCarrier): UserRole | null {
  const mode = getAuthMode()
  if (mode === 'open') return 'admin'
  if (mode === 'misconfigured') return null

  if (tokenMatches(bearerToken(request))) return 'admin'
  return verifySession(readCookie(request, SESSION_COOKIE)) ? 'admin' : null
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
