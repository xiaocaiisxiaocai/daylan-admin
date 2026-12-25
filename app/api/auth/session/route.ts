import { NextResponse } from 'next/server'
import { z } from 'zod'

import {
  DEVICE_COOKIE,
  DEVICE_MAX_AGE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createDeviceCookie,
  createSessionCookie,
  getAuthMode,
  getDeviceId,
  revokeSession,
  tokenMatches,
} from '@/lib/auth/session'
import { AUTH_LIMIT, getClientKey, rateLimitByKey, refundRateLimit } from '@/lib/rate-limit'

const loginSchema = z.object({ token: z.string().min(1).max(200) })

/** httpOnly：脚本读不到，降低 XSS 窃取风险。写入与清除必须使用相同属性，浏览器才会覆盖同一个 Cookie */
const cookieOptions = (path: string, maxAge: number) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path,
  maxAge,
})

/** 登录：口令正确时签发会话 */
export async function POST(request: Request) {
  // 登录成功过的设备用自己的额度，不会被其他访客的失败尝试锁在门外
  const device = getDeviceId(request)
  const limitKey = `auth:login:${device ? `device:${device}` : getClientKey(request)}`
  const limited = rateLimitByKey(limitKey, AUTH_LIMIT)
  if (limited) return limited

  const mode = getAuthMode()
  if (mode === 'misconfigured') {
    return NextResponse.json({ message: 'Authentication is not configured' }, { status: 503 })
  }
  // 开发环境未启用口令：无需登录
  if (mode === 'open') return NextResponse.json({ ok: true, enforced: false })

  const parsed = loginSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success || !tokenMatches(parsed.data.token)) {
    return NextResponse.json({ message: 'Invalid token' }, { status: 401 })
  }

  refundRateLimit(limitKey)
  const response = NextResponse.json({ ok: true, enforced: true })
  response.cookies.set(SESSION_COOKIE, createSessionCookie() ?? '', cookieOptions('/', SESSION_MAX_AGE))
  if (!device) response.cookies.set(DEVICE_COOKIE, createDeviceCookie() ?? '', cookieOptions('/api/auth', DEVICE_MAX_AGE))
  return response
}

/** 退出登录：服务端注销会话，并清除 Cookie */
export async function DELETE(request: Request) {
  revokeSession(request)
  const response = new NextResponse(null, { status: 204 })
  response.cookies.set(SESSION_COOKIE, '', cookieOptions('/', 0))
  return response
}
