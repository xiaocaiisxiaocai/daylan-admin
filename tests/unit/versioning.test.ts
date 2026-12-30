import { describe, expect, it } from 'vitest'

import { ApiError, conflictOf } from '@/lib/api-client'
import { errorMessageKey } from '@/lib/error-message'
import { conflictResponse, ifMatch, isStale } from '@/lib/versioning'

const withHeader = (value?: string) => ({ headers: new Headers(value === undefined ? {} : { 'If-Match': value }) })

describe('isStale', () => {
  it('没带或写 * 时不检查', () => {
    for (const value of [undefined, '', '*']) expect(isStale(withHeader(value), 3)).toBe(false)
  })
  it('版本一致才放行，兼容代理改写成的弱标签', () => {
    expect(isStale({ headers: new Headers(ifMatch(3)) }, 3)).toBe(false)
    expect(isStale(withHeader('W/"3"'), 3)).toBe(false)
    expect(isStale({ headers: new Headers(ifMatch(2)) }, 3)).toBe(true)
  })
  it('格式不对算过期，不能当作没带', () => {
    for (const value of ['3', '"abc"', '"3', '"3", "4"']) expect(isStale(withHeader(value), 3), value).toBe(true)
  })
})

describe('冲突响应', () => {
  it('412 并带上当前内容，客户端能取出来', async () => {
    const response = conflictResponse({ version: 5 })
    expect(response.status).toBe(412)
    const error = new ApiError('x', response.status, await response.json())
    expect(conflictOf(error)).toEqual({ version: 5 })
    expect(errorMessageKey(error)).toBe('errors.conflict')
  })
  it('其他错误不是冲突', () => {
    expect(conflictOf(new ApiError('x', 409, { current: {} }))).toBeNull()
    expect(conflictOf(new ApiError('x', 412, null))).toBeNull()
    expect(conflictOf(new TypeError('x'))).toBeNull()
  })
})
