import { NextResponse } from 'next/server'
import { z } from 'zod'

import { AUTH_LIMIT, rateLimit } from '@/lib/rate-limit'
import { SESSION_COOKIE, SESSION_MAX_AGE, getAuthMode, sessionCookieValue, tokenMatches } from '@/lib/auth/session'

const loginSchema = z.object({ token: z.string().min(1).max(200) })

/** 登录：口令正确时写入 httpOnly 会话 Cookie（脚本读不到，降低 XSS 窃取风险） */
export async function POST(request: Request) {
  const limited = rateLimit(request, 'auth:login', AUTH_LIMIT)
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

  const response = NextResponse.json({ ok: true, enforced: true })
  response.cookies.set(SESSION_COOKIE, sessionCookieValue(parsed.data.token), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  })
  return response
}

/** 退出登录 */
export async function DELETE() {
  const response = new NextResponse(null, { status: 204 })
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 })
  return response
}
