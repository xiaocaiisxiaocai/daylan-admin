/**
 * Markdown 编辑命令（纯函数）
 * 每个命令返回「把 [from, to) 替换为 insert，并选中 [selectionStart, selectionEnd)」，
 * 由组件用浏览器原生的插入命令执行，这样 Ctrl+Z 仍能逐步撤销。
 */

/** 所在行的行首。lastIndexOf 的负数起点会被当成 0，文本以换行开头时会误判，单独处理 */
const lineStart = (text: string, index: number) => (index === 0 ? 0 : text.lastIndexOf('\n', index - 1) + 1)

export type TextEdit = { from: number; to: number; insert: string; selectionStart: number; selectionEnd: number }

/** 行内标记（加粗、斜体、代码）：已包裹则去掉，否则加上；没有选中文字时插入占位文字并选中它 */
export function toggleWrap(text: string, start: number, end: number, marker: string, placeholder: string): TextEdit {
  const size = marker.length
  const outside = text.slice(start - size, start) === marker && text.slice(end, end + size) === marker
  // 斜体的 * 不能误认加粗的 **
  const isPartOfLonger = size === 1 && text[start - 2] === marker && text[end + 1] === marker && text[start - 3] !== marker
  if (start >= size && outside && !isPartOfLonger) {
    const insert = text.slice(start, end)
    return { from: start - size, to: end + size, insert, selectionStart: start - size, selectionEnd: end - size }
  }
  const body = text.slice(start, end) || placeholder
  return { from: start, to: end, insert: marker + body + marker, selectionStart: start + size, selectionEnd: start + size + body.length }
}

export type LinePrefix = 'h2' | 'bullet' | 'ordered' | 'task' | 'quote'

const PREFIX: Record<LinePrefix, { match: RegExp; make: (index: number) => string }> = {
  h2: { match: /^## /, make: () => '## ' },
  bullet: { match: /^- (?!\[[ x]\] )/, make: () => '- ' },
  ordered: { match: /^\d+\. /, make: (index) => `${index + 1}. ` },
  task: { match: /^- \[[ x]\] /, make: () => '- [ ] ' },
  quote: { match: /^> /, make: () => '> ' },
}
const ANY_PREFIX = /^(#{1,6} |- \[[ x]\] |- |\d+\. |> )/

/** 行级标记：作用于选区覆盖的所有行；全部已有该标记则去掉，否则统一替换为该标记 */
export function togglePrefix(text: string, start: number, end: number, kind: LinePrefix): TextEdit {
  const from = lineStart(text, start)
  // 选区末尾恰好停在下一行行首时，不把下一行算进来
  const probe = end > start && text[end - 1] === '\n' ? end - 1 : end
  const next = text.indexOf('\n', probe)
  const to = next === -1 ? text.length : next
  const lines = text.slice(from, to).split('\n')
  const { match, make } = PREFIX[kind]
  const active = lines.every((line) => match.test(line))
  const insert = lines.map((line, index) => (active ? line.replace(match, '') : make(index) + line.replace(ANY_PREFIX, ''))).join('\n')
  const collapsed = start === end && lines.length === 1
  const caret = from + insert.length
  return { from, to, insert, selectionStart: collapsed ? caret : from, selectionEnd: caret }
}

/** 在列表 / 引用行末回车：自动续上标记；当前项为空时结束列表。不适用时返回 null，交给浏览器默认换行 */
export function continueList(text: string, caret: number): TextEdit | null {
  const from = lineStart(text, caret)
  const line = text.slice(from, caret)
  const match = /^(\s*)(- \[[ x]\] |- |> |(\d+)\. )(.*)$/.exec(line)
  if (!match) return null
  const [, indent = '', marker = '', order, body = ''] = match
  if (!body.trim()) return { from, to: caret, insert: '', selectionStart: from, selectionEnd: from }
  const nextMarker = order ? `${Number(order) + 1}. ` : marker.replace('[x]', '[ ]')
  const insert = `\n${indent}${nextMarker}`
  return { from: caret, to: caret, insert, selectionStart: caret + insert.length, selectionEnd: caret + insert.length }
}
