import { describe, expect, it } from 'vitest'

import { applyTextChange, emptyMention, findMentionTrigger, insertMention, mentionSegments, searchPeople, type MentionValue } from '@/lib/inputs/mention'

const plain = (text: string): MentionValue => ({ text, mentions: [] })
const zhang = { id: 'u1', name: '张三' }

describe('触发', () => {
  it('行首、空格、中文与标点之后触发；邮箱里的 @ 不触发', () => {
    expect(findMentionTrigger(plain('@张'), 2)).toEqual({ start: 0, query: '张' })
    expect(findMentionTrigger(plain('请@li'), 4)).toEqual({ start: 1, query: 'li' })
    expect(findMentionTrigger(plain('（@'), 2)).toEqual({ start: 1, query: '' })
    expect(findMentionTrigger(plain('a@b'), 3)).toBeNull()
    expect(findMentionTrigger(plain('@张 三'), 4)).toBeNull()
  })
  it('光标位于已完成的提及之后不再触发', () => {
    const { value, caret } = insertMention(plain('@'), 0, 1, zhang)
    expect(findMentionTrigger(value, caret - 1)).toBeNull()
  })
})

describe('插入与编辑', () => {
  it('替换关键字、补一个空格、返回光标位置', () => {
    const { value, caret } = insertMention(plain('请 @zh 看下'), 2, 5, zhang)
    expect(value.text).toBe('请 @张三 看下')
    expect(value.mentions).toEqual([{ ...zhang, start: 2, end: 5 }])
    expect(caret).toBe(6)
  })
  it('前面插入文字时区间平移，后面编辑不受影响', () => {
    const { value } = insertMention(emptyMention, 0, 0, zhang)
    const moved = applyTextChange(value, `你好${value.text}`)
    expect(moved.mentions[0]).toMatchObject({ start: 2, end: 5 })
    expect(applyTextChange(moved, `${moved.text}再见`).mentions).toEqual(moved.mentions)
  })
  it('改动提及本身后作废；重名的两个人各自保留 id', () => {
    const { value } = insertMention(emptyMention, 0, 0, zhang)
    expect(applyTextChange(value, '@张 ').mentions).toEqual([])
    const second = insertMention({ ...value, text: `${value.text}@` }, 4, 5, { id: 'u2', name: '张三' })
    expect(second.value.mentions.map((m) => m.id)).toEqual(['u1', 'u2'])
  })
  it('片段拼回去等于原文', () => {
    const { value } = insertMention(plain('请 @ 看下'), 2, 3, zhang)
    const segments = mentionSegments(value)
    expect(segments.map((s) => s.text).join('')).toBe(value.text)
    expect(segments.filter((s) => s.mention)).toHaveLength(1)
  })
})

it('搜索支持姓名、说明与关键字（拼音），并限制条数', () => {
  const people = [{ ...zhang, keywords: ['zhangsan'] }, { id: 'u2', name: '李四', description: '设计' }]
  expect(searchPeople(people, 'ZHANG').map((p) => p.id)).toEqual(['u1'])
  expect(searchPeople(people, '设计').map((p) => p.id)).toEqual(['u2'])
  expect(searchPeople(people, '', 1)).toHaveLength(1)
})
