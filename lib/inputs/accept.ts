/**
 * 判断文件是否符合 `<input accept>` 的规则（纯函数）
 * 原生 accept 只约束文件选择框，拖拽进来的文件不受限制，必须自己校验。
 * 这只是交互提示：类型来自扩展名，可以伪造，服务端仍需检查文件内容。
 */
export function matchesAccept(file: Pick<File, 'name' | 'type'>, accept: string | undefined): boolean {
  const rules = (accept ?? '')
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
  if (!rules.length) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return rules.some((rule) => {
    if (rule === '*/*') return true
    if (rule.startsWith('.')) return name.endsWith(rule)
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1))
    return type === rule
  })
}
