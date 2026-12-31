import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/api-client'
import { errorMessageKey } from '@/lib/error-message'
import zhCN from '@/lib/i18n/messages/zh-CN'

const read = (key: string) => key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], zhCN)

describe('errorMessageKey', () => {
  it('按状态码给出文案，不透出接口返回的英文', () => {
    expect(errorMessageKey(new ApiError('Too many requests', 429))).toBe('errors.tooMany')
    expect(errorMessageKey(new ApiError('boom', 500))).toBe('errors.server')
    expect(errorMessageKey(new ApiError('File too large', 413))).toBe('errors.fileTooLarge')
    expect(errorMessageKey(new ApiError('Unsupported file type', 415))).toBe('errors.fileType')
    expect(errorMessageKey(new ApiError('teapot', 418))).toBe('errors.unknown')
    expect(errorMessageKey(new TypeError('Failed to fetch'))).toBe('errors.network')
    expect(errorMessageKey('oops')).toBe('errors.unknown')
  })
  it('校验信息本身就是 i18n key，原样使用', () => {
    expect(errorMessageKey(new ApiError('users.validation.emailTaken', 409))).toBe('users.validation.emailTaken')
  })
  it('返回的 key 都有对应文案', () => {
    for (const status of [400, 401, 403, 404, 412, 413, 415, 422, 429, 500, 503]) {
      expect(typeof read(errorMessageKey(new ApiError('x', status))), String(status)).toBe('string')
    }
  })
})
