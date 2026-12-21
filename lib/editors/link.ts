/**
 * 富文本链接地址校验（纯函数）
 * ------------------------------------------------------------------
 * 富文本里的链接是 XSS 的经典入口：`javascript:alert(1)`、`data:text/html,...`。
 * 规则：只放行 http / https / mailto / tel、站内相对路径与页内锚点；其余一律拒绝。
 * 浏览器会忽略 scheme 中的空白与控制字符（`java\nscript:` 也会被当作 javascript:），
 * 因此校验前先把它们去掉，再判断 scheme。
 */

const ALLOWED_SCHEMES = new Set(['http', 'https', 'mailto', 'tel'])

const STRIP = /[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g

/** 提取 scheme（小写）；没有 scheme 返回 null */
function schemeOf(url: string): string | null {
  const compact = url.replace(STRIP, '')
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(compact)
  return match ? (match[1] ?? '').toLowerCase() : null
}

export function isSafeLinkUrl(url: string | null | undefined): boolean {
  if (!url) return false
  const trimmed = url.trim()
  if (!trimmed) return false
  const scheme = schemeOf(trimmed)
  if (scheme !== null) return ALLOWED_SCHEMES.has(scheme)
  // 无 scheme：只接受站内路径（/a）与锚点（#a）；`//evil.com` 是协议相对地址，指向外部站点，也拒绝
  // 浏览器会把 `\` 当作 `/`，并忽略制表符 / 换行，所以 `/\evil.com`、`/<Tab>/evil.com` 也等价于 `//evil.com`；
  // 判断前先去掉被忽略的字符、统一斜杠方向
  const normalized = trimmed.replace(STRIP, '').replace(/\\/g, '/')
  if (normalized.startsWith('//')) return false
  return normalized.startsWith('/') || normalized.startsWith('#')
}

/**
 * 把用户输入规范化为可保存的链接：
 * 「example.com」补全为 https://example.com，「a@b.com」补全为 mailto:；不安全或无法识别返回 null。
 */
export function normalizeLinkUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  if (schemeOf(trimmed) !== null || trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return isSafeLinkUrl(trimmed) ? trimmed : null
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return `mailto:${trimmed}`
  // 看起来像域名（含点、无空格）：补全 https://
  if (/^[^\s/\\]+\.[^\s/\\]+(\/\S*)?$/.test(trimmed)) return `https://${trimmed}`
  return null
}
