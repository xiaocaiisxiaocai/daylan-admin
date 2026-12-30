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

const TYPE_LABELS: Record<string, string> = {
  'image/jpeg': 'JPG',
  'image/svg+xml': 'SVG',
  'text/plain': 'TXT',
  'text/markdown': 'MD',
  'application/msword': 'DOC',
  'application/vnd.ms-excel': 'XLS',
  'application/vnd.ms-powerpoint': 'PPT',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
  '.jpeg': 'JPG',
}

/**
 * 把 accept 规则转成给用户看的类型名：'image/png,.xlsx' → ['PNG', 'XLSX']。
 * 'image/*' 这类通配由 groups 提供本地化名称；返回空数组表示不限类型。
 */
export function describeAccept(accept: string | undefined, groups: Record<'image' | 'video' | 'audio', string>): string[] {
  const rules = (accept ?? '')
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
  if (rules.includes('*/*')) return []
  const labels = rules.map((rule) => {
    if (rule.endsWith('/*')) return groups[rule.slice(0, -2) as keyof typeof groups] ?? rule
    return TYPE_LABELS[rule] ?? rule.replace(/^(\.|[^/]+\/(x-)?)/, '').toUpperCase()
  })
  return [...new Set(labels)]
}
