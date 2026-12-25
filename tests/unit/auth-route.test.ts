import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DELETE, POST } from '@/app/api/auth/session/route'
import { DEVICE_COOKIE, SESSION_COOKIE, getRole } from '@/lib/auth/session'
import { AUTH_LIMIT, resetRateLimits } from '@/lib/rate-limit'

const url = 'http://localhost/api/auth/session'
const login = (token: string, cookie = '') =>
  POST(new Request(url, { method: 'POST', headers: { cookie }, body: JSON.stringify({ token }) }))
const readCookie = (response: Response, name: string) =>
  response.headers
    .getSetCookie()
    .find((line) => line.startsWith(`${name}=`))
    ?.split(';')[0]

beforeEach(() => {
  resetRateLimits()
  vi.stubEnv('ADMIN_TOKEN', 's3cret')
  vi.stubEnv('TRUST_PROXY', '')
  vi.stubEnv('VERCEL', '')
})
afterEach(() => vi.unstubAllEnvs())

describe('登录限流', () => {
  it('登录成功不占用额度', async () => {
    for (let i = 0; i < AUTH_LIMIT.limit * 2; i++) expect((await login('s3cret')).status).toBe(200)
  })
  it('失败次数用完后，未知设备即使口令正确也被拒绝，防止继续猜测', async () => {
    for (let i = 0; i < AUTH_LIMIT.limit; i++) expect((await login('wrong')).status).toBe(401)
    expect((await login('wrong')).status).toBe(429)
    expect((await login('s3cret')).status).toBe(429)
  })
  it('其他访客刷满公共额度时，登录过的设备不受影响；它自己的失败次数同样有上限', async () => {
    const device = readCookie(await login('s3cret'), DEVICE_COOKIE) as string
    for (let i = 0; i < AUTH_LIMIT.limit; i++) await login('wrong')
    expect((await login('s3cret')).status).toBe(429)
    expect((await login('s3cret', device)).status).toBe(200)
    for (let i = 0; i < AUTH_LIMIT.limit; i++) expect((await login('wrong', device)).status).toBe(401)
    expect((await login('s3cret', device)).status).toBe(429)
  })
  it('伪造设备 Cookie 不能换来新的额度', async () => {
    for (let i = 0; i < AUTH_LIMIT.limit; i++) await login('wrong', `${DEVICE_COOKIE}=fake${i}.signature`)
    expect((await login('wrong', `${DEVICE_COOKIE}=another.signature`)).status).toBe(429)
  })
})

describe('退出登录', () => {
  it('清除 Cookie，并让已复制走的会话失效', async () => {
    const session = readCookie(await login('s3cret'), SESSION_COOKIE) as string
    const request = () => new Request(url, { method: 'DELETE', headers: { cookie: session } })
    expect(getRole(request())).toBe('admin')
    const response = await DELETE(request())
    expect(response.status).toBe(204)
    expect(readCookie(response, SESSION_COOKIE)).toBe(`${SESSION_COOKIE}=`)
    expect(getRole(request())).toBeNull()
  })
})
