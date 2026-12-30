/**
 * 乐观并发控制（纯函数）
 * ------------------------------------------------------------------
 * 每条数据带一个递增的 version。编辑时用 If-Match 带上打开时看到的版本：
 *  - 与当前版本一致 → 保存；
 *  - 不一致 → 412，并返回当前内容，由用户决定载入最新内容还是覆盖；
 *  - 没带 If-Match（脚本、旧客户端）→ 不检查，直接保存。
 */
export type Versioned = { version: number }

export const ifMatch = (version: number) => ({ 'If-Match': `"${version}"` })

/** 请求里的版本已过期；带了但格式不对也算过期，不能当作没带 */
export function isStale(request: { headers: Pick<Headers, 'get'> }, current: number): boolean {
  const header = request.headers.get('if-match')?.trim()
  if (!header || header === '*') return false
  const match = /^(?:W\/)?"(\d+)"$/.exec(header)
  return !match || Number(match[1]) !== current
}

export function conflictResponse(current: Versioned): Response {
  return Response.json({ message: 'Version conflict', current }, { status: 412 })
}
