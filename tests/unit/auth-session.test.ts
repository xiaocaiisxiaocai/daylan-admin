import { afterEach, describe, expect, it, vi } from 'vitest'

import { safeRedirectTarget } from '@/lib/auth/redirect'
import { decidePageAccess } from '@/lib/auth/page-access'
import {
  DEVICE_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createDeviceCookie,
  createSessionCookie,
  getAuthMode,
  getDeviceId,
  getRole,
  requirePermission,
  revokeSession,
  tokenMatches,
} from '@/lib/auth/session'

const req = (headers: Record<string, string> = {}) => new Request('http://localhost/api/users', { headers })

afterEach(() => vi.unstubAllEnvs())

describe('getAuthMode', () => {
  it('设置了口令 → 强制校验；未设置时开发环境放行、生产环境拒绝', () => {
    vi.stubEnv('ADMIN_TOKEN', 's3cret')
    expect(getAuthMode()).toBe('enforced')

    vi.stubEnv('ADMIN_TOKEN', '')
    vi.stubEnv('NODE_ENV', 'development')
    expect(getAuthMode()).toBe('open')

    vi.stubEnv('NODE_ENV', 'production')
    expect(getAuthMode()).toBe('misconfigured')
  })
  it('只有空白的口令视为未设置', () => {
    vi.stubEnv('ADMIN_TOKEN', '   ')
    vi.stubEnv('NODE_ENV', 'production')
    expect(getAuthMode()).toBe('misconfigured')
  })
})

describe('强制校验模式', () => {
  const setup = () => vi.stubEnv('ADMIN_TOKEN', 's3cret')

  it('没有凭据 → 401', async () => {
    setup()
    const denied = requirePermission(req(), 'users:view')
    expect(denied?.status).toBe(401)
    expect(await denied?.json()).toEqual({ message: 'Unauthorized' })
  })
  it('Bearer 口令正确 → 放行；错误或前缀不对 → 401', () => {
    setup()
    expect(requirePermission(req({ authorization: 'Bearer s3cret' }), 'users:delete')).toBeNull()
    expect(requirePermission(req({ authorization: 'bearer s3cret' }), 'users:delete')).toBeNull()
    expect(requirePermission(req({ authorization: 'Bearer wrong' }), 'users:delete')?.status).toBe(401)
    expect(requirePermission(req({ authorization: 's3cret' }), 'users:delete')?.status).toBe(401)
    expect(requirePermission(req({ authorization: 'Bearer ' }), 'users:delete')?.status).toBe(401)
  })
  it('会话 Cookie 正确 → 放行；口令原文、改过的内容、换了名字的 Cookie 都不行', () => {
    setup()
    const session = createSessionCookie() as string
    const [expires, id, signature] = session.split('.')
    expect(getRole(req({ cookie: `theme=dark; ${SESSION_COOKIE}=${session}` }))).toBe('admin')
    for (const bad of [
      's3cret',
      '',
      `${Number(expires) + 1000}.${id}.${signature}`,
      `${expires}.${id}x.${signature}`,
      `${expires}.${id}.`,
      `${session}.extra`,
    ]) {
      expect(getRole(req({ cookie: `${SESSION_COOKIE}=${bad}` })), bad).toBeNull()
    }
    expect(getRole(req({ cookie: `x${SESSION_COOKIE}=${session}` }))).toBeNull()
  })
  it('服务端校验过期时间，不依赖浏览器删除 Cookie', () => {
    setup()
    const lifetime = SESSION_MAX_AGE * 1000
    const cookie = (issuedAt: number) => `${SESSION_COOKIE}=${createSessionCookie(issuedAt)}`
    expect(getRole(req({ cookie: cookie(Date.now() - lifetime + 60_000) }))).toBe('admin')
    expect(getRole(req({ cookie: cookie(Date.now() - lifetime - 1) }))).toBeNull()
  })
  it('退出登录只注销当前会话；更换口令让所有会话失效', () => {
    setup()
    const a = req({ cookie: `${SESSION_COOKIE}=${createSessionCookie()}` })
    const b = req({ cookie: `${SESSION_COOKIE}=${createSessionCookie()}` })
    revokeSession(a)
    expect(getRole(a)).toBeNull()
    expect(getRole(b)).toBe('admin')
    vi.stubEnv('ADMIN_TOKEN', 'rotated')
    expect(getRole(b)).toBeNull()
  })
  it('设备 Cookie 只能识别设备，不能当作会话使用', () => {
    setup()
    const device = createDeviceCookie() as string
    expect(getDeviceId(req({ cookie: `${DEVICE_COOKIE}=${device}` }))).toBe(device.split('.')[0])
    expect(getDeviceId(req({ cookie: `${DEVICE_COOKIE}=forged.${device.split('.')[1]}` }))).toBeNull()
    expect(getDeviceId(req())).toBeNull()
    expect(getRole(req({ cookie: `${SESSION_COOKIE}=${device}` }))).toBeNull()
  })
})

describe('decidePageAccess', () => {
  it('未登录去登录页，权限不足显示 403，未登记的路由交给布局处理', () => {
    expect(decidePageAccess(null, 'users:view')).toBe('login')
    expect(decidePageAccess('viewer', 'settings:view')).toBe('forbidden')
    expect(decidePageAccess('viewer', 'users:view')).toBe('allow')
    expect(decidePageAccess('unknown-role', 'users:view')).toBe('forbidden')
    expect(decidePageAccess(null, undefined)).toBe('allow')
  })
})

describe('未配置口令', () => {
  it('开发环境放行', () => {
    vi.stubEnv('ADMIN_TOKEN', '')
    vi.stubEnv('NODE_ENV', 'development')
    expect(requirePermission(req(), 'users:delete')).toBeNull()
  })
  it('生产环境一律 503，即使带了 Authorization', () => {
    vi.stubEnv('ADMIN_TOKEN', '')
    vi.stubEnv('NODE_ENV', 'production')
    expect(requirePermission(req(), 'users:view')?.status).toBe(503)
    expect(requirePermission(req({ authorization: 'Bearer anything' }), 'users:view')?.status).toBe(503)
  })
})

describe('tokenMatches', () => {
  it('未配置口令时任何输入都不匹配（包括空字符串）', () => {
    vi.stubEnv('ADMIN_TOKEN', '')
    expect(tokenMatches('')).toBe(false)
    expect(tokenMatches(null)).toBe(false)
    expect(tokenMatches('x')).toBe(false)
  })
  it('长度不同的输入不会抛错', () => {
    vi.stubEnv('ADMIN_TOKEN', 's3cret')
    expect(tokenMatches('s')).toBe(false)
    expect(tokenMatches('s3cret'.repeat(50))).toBe(false)
    expect(tokenMatches('s3cret')).toBe(true)
  })
})

describe('safeRedirectTarget', () => {
  it('站内路径原样放行', () => {
    expect(safeRedirectTarget('/users?page=2&sort=name.asc')).toBe('/users?page=2&sort=name.asc')
  })
  it('空值、外部地址、协议相对地址、反斜杠变体都回退到默认页', () => {
    for (const bad of [
      '',
      null,
      undefined,
      'https://evil.com',
      'javascript:alert(1)',
      '//evil.com',
      '/\\evil.com',
      '\\\\evil.com',
      '/\t/evil.com',
      'users',
    ]) {
      expect(safeRedirectTarget(bad), JSON.stringify(bad)).toBe('/dashboard')
    }
  })
  it('不会跳回登录页自身', () => {
    expect(safeRedirectTarget('/login')).toBe('/dashboard')
    expect(safeRedirectTarget('/login?next=/users')).toBe('/dashboard')
  })
})
