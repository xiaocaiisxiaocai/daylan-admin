import { afterEach, describe, expect, it, vi } from 'vitest'

import { safeRedirectTarget } from '@/lib/auth/redirect'
import { SESSION_COOKIE, getAuthMode, getRole, requirePermission, sessionCookieValue, tokenMatches } from '@/lib/auth/session'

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
  it('会话 Cookie 正确 → 放行；直接把口令原文放进 Cookie 不行', () => {
    setup()
    const good = `theme=dark; ${SESSION_COOKIE}=${sessionCookieValue('s3cret')}`
    expect(getRole(req({ cookie: good }))).toBe('admin')
    expect(getRole(req({ cookie: `${SESSION_COOKIE}=s3cret` }))).toBeNull()
    expect(getRole(req({ cookie: `${SESSION_COOKIE}=${sessionCookieValue('other')}` }))).toBeNull()
    expect(getRole(req({ cookie: `x${SESSION_COOKIE}=${sessionCookieValue('s3cret')}` }))).toBeNull()
  })
  it('Cookie 里只有摘要，不含口令原文', () => {
    expect(sessionCookieValue('s3cret')).toMatch(/^[0-9a-f]{64}$/)
    expect(sessionCookieValue('s3cret')).not.toContain('s3cret')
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
