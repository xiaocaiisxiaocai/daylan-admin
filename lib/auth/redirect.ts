/**
 * 登录后的跳转目标校验（纯函数）
 * 只允许站内路径：拒绝绝对地址、协议相对地址（//evil.com）以及浏览器会当作 // 处理的 /\evil.com。
 * 不合法一律回退到默认页，避免登录页被用作开放跳转。
 */
export const DEFAULT_AFTER_LOGIN = '/dashboard'

const IGNORED_BY_BROWSERS = /[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g

export function safeRedirectTarget(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_AFTER_LOGIN
  const normalized = raw.replace(IGNORED_BY_BROWSERS, '').replace(/\\/g, '/')
  if (!normalized.startsWith('/') || normalized.startsWith('//')) return DEFAULT_AFTER_LOGIN
  // 登录页自身不能当作目标，否则登录成功后又回到登录页
  if (normalized === '/login' || normalized.startsWith('/login?') || normalized.startsWith('/login/')) {
    return DEFAULT_AFTER_LOGIN
  }
  return raw.trim()
}
