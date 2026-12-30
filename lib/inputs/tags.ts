/**
 * 标签输入的拆分与合并（纯函数）
 */

/** 半角 / 全角逗号、换行、制表符：覆盖手动输入、从文档粘贴、从表格粘贴一列或一行 */
const SEPARATOR = /[,，\r\n\t]+/

export const hasTagSeparator = (text: string) => SEPARATOR.test(text)

/**
 * 把一段文本并入已有标签：按分隔符拆开、去空白、去重。
 * 超出 max 的部分放在 rest 里原样返回，由界面保留在输入框中，不能悄悄丢掉。
 */
export function mergeTags(current: string[], text: string, max: number): { tags: string[]; rest: string[] } {
  const tags = [...current]
  const rest: string[] = []
  for (const part of text.split(SEPARATOR)) {
    const tag = part.trim()
    if (!tag || tags.includes(tag) || rest.includes(tag)) continue
    if (tags.length < max) tags.push(tag)
    else rest.push(tag)
  }
  return { tags, rest }
}
