/**
 * 「@提及」文本模型（纯函数）
 * ------------------------------------------------------------------
 * 值 = 纯文本 + 带 id 的区间。不能只存「@姓名」再反查：重名会指错人，改名后也找不到。
 * 用户继续编辑文本时，区间随之平移；提及本身被改动则作废（变回普通文字）。
 */

export type Mention = { id: string; name: string; start: number; end: number }
export type MentionValue = { text: string; mentions: Mention[] }
export type MentionPerson = { id: string; name: string; description?: string; keywords?: string[] }

export const emptyMention: MentionValue = { text: '', mentions: [] }

const MAX_QUERY = 20

/**
 * 光标前是否正在输入「@关键字」。
 * @ 前面是字母或数字时不触发，否则输入邮箱 a@b.com 会弹出人员列表。
 */
export function findMentionTrigger(value: MentionValue, caret: number): { start: number; query: string } | null {
  const before = value.text.slice(0, caret)
  const start = before.lastIndexOf('@')
  if (start === -1) return null
  const query = before.slice(start + 1)
  if (query.length > MAX_QUERY || /\s/.test(query)) return null
  if (/[A-Za-z0-9_.+-]/.test(before[start - 1] ?? '')) return null
  // 已经完成的提及不再触发
  if (value.mentions.some((mention) => start >= mention.start && start < mention.end)) return null
  return { start, query }
}

/** 文本从 previous 变为 next 后，平移或作废已有的提及区间 */
export function applyTextChange(previous: MentionValue, next: string): MentionValue {
  const { text } = previous
  const limit = Math.min(text.length, next.length)
  let prefix = 0
  while (prefix < limit && text[prefix] === next[prefix]) prefix++
  let suffix = 0
  while (suffix < limit - prefix && text[text.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix++
  const changedEnd = text.length - suffix
  const delta = next.length - text.length
  const mentions = previous.mentions.flatMap((mention) => {
    if (mention.end <= prefix) return [mention]
    if (mention.start >= changedEnd) return [{ ...mention, start: mention.start + delta, end: mention.end + delta }]
    return []
  })
  // 相同字符相邻时差异位置有歧义（如在「@@张三」前删一个 @），最后以实际文本为准再核对一遍
  return { text: next, mentions: mentions.filter((m) => next.slice(m.start, m.end) === `@${m.name}`) }
}

/** 把「@关键字」替换为选中的人，末尾补一个空格；返回新的值与光标位置 */
export function insertMention(value: MentionValue, start: number, caret: number, person: Pick<MentionPerson, 'id' | 'name'>) {
  const token = `@${person.name}`
  const tail = value.text.slice(caret)
  const gap = tail.startsWith(' ') ? '' : ' '
  const changed = applyTextChange(value, value.text.slice(0, start) + token + gap + tail)
  const end = start + token.length
  const mentions = [...changed.mentions.filter((m) => m.end <= start || m.start >= end), { id: person.id, name: person.name, start, end }]
  return { value: { text: changed.text, mentions: mentions.sort((a, b) => a.start - b.start) }, caret: end + 1 }
}

/** 切成普通文字与提及相间的片段，用于只读渲染 */
export function mentionSegments({ text, mentions }: MentionValue): { text: string; mention?: Mention }[] {
  const segments: { text: string; mention?: Mention }[] = []
  let cursor = 0
  for (const mention of [...mentions].sort((a, b) => a.start - b.start)) {
    if (mention.start < cursor || mention.end > text.length) continue
    if (mention.start > cursor) segments.push({ text: text.slice(cursor, mention.start) })
    segments.push({ text: text.slice(mention.start, mention.end), mention })
    cursor = mention.end
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) })
  return segments
}

export function searchPeople<T extends MentionPerson>(people: readonly T[], query: string, limit = 6): T[] {
  const needle = query.trim().toLowerCase()
  const hits = needle
    ? people.filter((person) => [person.name, person.description ?? '', ...(person.keywords ?? [])].some((field) => field.toLowerCase().includes(needle)))
    : people
  return hits.slice(0, limit)
}
