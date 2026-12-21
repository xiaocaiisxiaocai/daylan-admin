import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { checkRateLimit, getClientKey, rateLimit, resetRateLimits } from '@/lib/rate-limit'

const opts = { limit: 3, windowMs: 1000 }

beforeEach(() => {
  resetRateLimits()
  vi.stubEnv('TRUST_PROXY', '1')
  vi.stubEnv('VERCEL', '')
})
afterEach(() => vi.unstubAllEnvs())

describe('checkRateLimit', () => {
  it('窗口内允许 limit 次，之后拒绝并给出等待秒数', () => {
    expect(checkRateLimit('k', opts, 0)).toEqual({ ok: true, remaining: 2 })
    expect(checkRateLimit('k', opts, 100)).toEqual({ ok: true, remaining: 1 })
    expect(checkRateLimit('k', opts, 200)).toEqual({ ok: true, remaining: 0 })
    expect(checkRateLimit('k', opts, 300)).toEqual({ ok: false, retryAfterSeconds: 1 })
  })
  it('窗口结束后重新计数', () => {
    for (let i = 0; i < 3; i++) checkRateLimit('k', opts, 0)
    expect(checkRateLimit('k', opts, 999).ok).toBe(false)
    expect(checkRateLimit('k', opts, 1000)).toEqual({ ok: true, remaining: 2 })
  })
  it('不同的键互不影响', () => {
    for (let i = 0; i < 3; i++) checkRateLimit('a', opts, 0)
    expect(checkRateLimit('a', opts, 1).ok).toBe(false)
    expect(checkRateLimit('b', opts, 1).ok).toBe(true)
  })
})

describe('rateLimit / getClientKey', () => {
  const req = (headers: Record<string, string> = {}) => new Request('http://localhost/api/x', { headers })

  it('可信代理下取 x-forwarded-for 的最后一段（客户端无法伪造），其次 x-real-ip，最后归入同一个桶', () => {
    expect(getClientKey(req({ 'x-forwarded-for': '6.6.6.6, 1.2.3.4' }))).toBe('1.2.3.4')
    expect(getClientKey(req({ 'x-real-ip': '5.6.7.8' }))).toBe('5.6.7.8')
    expect(getClientKey(req())).toBe('unknown')
  })
  it('格式不像 IP 的值不能当桶名', () => {
    expect(getClientKey(req({ 'x-forwarded-for': 'a'.repeat(500) }))).toBe('unknown')
    expect(getClientKey(req({ 'x-forwarded-for': '1.2.3.4<script>' }))).toBe('unknown')
  })
  it('未配置可信代理时忽略所有转发头，伪造 IP 无法换桶', () => {
    vi.stubEnv('TRUST_PROXY', '')
    expect(getClientKey(req({ 'x-forwarded-for': '1.2.3.4' }))).toBe('unknown')
    expect(getClientKey(req({ 'x-real-ip': '5.6.7.8' }))).toBe('unknown')
  })
  it('Vercel 环境自动信任转发头', () => {
    vi.stubEnv('TRUST_PROXY', '')
    vi.stubEnv('VERCEL', '1')
    expect(getClientKey(req({ 'x-forwarded-for': '1.2.3.4' }))).toBe('1.2.3.4')
  })
  it('桶数量有硬上限：大量不同的键不会让内存无限增长，且最新的键仍可用', () => {
    for (let i = 0; i < 12_000; i++) checkRateLimit(`flood:${i}`, opts, 0)
    // 最老的被淘汰，重新计数；最新的仍保留各自的计数
    expect(checkRateLimit('flood:0', opts, 1)).toEqual({ ok: true, remaining: 2 })
    expect(checkRateLimit('flood:11999', opts, 1)).toEqual({ ok: true, remaining: 1 })
  })
  it('超限时返回 429 与 Retry-After，未超限返回 null', async () => {
    const request = req({ 'x-forwarded-for': '9.9.9.9' })
    expect(rateLimit(request, 'test', opts)).toBeNull()
    expect(rateLimit(request, 'test', opts)).toBeNull()
    expect(rateLimit(request, 'test', opts)).toBeNull()
    const blocked = rateLimit(request, 'test', opts)
    expect(blocked?.status).toBe(429)
    expect(blocked?.headers.get('Retry-After')).toMatch(/^\d+$/)
    expect(await blocked?.json()).toEqual({ message: 'Too many requests' })
  })
  it('不同接口名各自计数', () => {
    const request = req({ 'x-forwarded-for': '8.8.8.8' })
    for (let i = 0; i < 3; i++) rateLimit(request, 'read', opts)
    expect(rateLimit(request, 'read', opts)?.status).toBe(429)
    expect(rateLimit(request, 'write', opts)).toBeNull()
  })
})
