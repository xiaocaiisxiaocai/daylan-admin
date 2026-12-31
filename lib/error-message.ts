import { ApiError } from '@/lib/api-client'
import type { MessageKey } from '@/lib/i18n'

/**
 * 把请求错误转换为 i18n key。
 * 接口返回的 message 是给开发者看的英文，不直接展示给用户；只有以 i18n key 形式返回的校验信息例外。
 */
export function errorMessageKey(error: unknown): MessageKey {
  // fetch 在断网、跨域被拒时抛出 TypeError
  if (error instanceof TypeError) return 'errors.network'
  if (!(error instanceof ApiError)) return 'errors.unknown'
  if (error.message.startsWith('users.validation.')) return error.message as MessageKey
  if (error.status === 401) return 'errors.unauthorized'
  if (error.status === 403) return 'errors.forbidden'
  if (error.status === 404) return 'errors.notFound'
  if (error.status === 412) return 'errors.conflict'
  if (error.status === 413) return 'errors.fileTooLarge'
  if (error.status === 415) return 'errors.fileType'
  if (error.status === 422) return 'errors.invalid'
  if (error.status === 429) return 'errors.tooMany'
  if (error.status === 503) return 'errors.unavailable'
  return error.status >= 500 ? 'errors.server' : 'errors.unknown'
}
