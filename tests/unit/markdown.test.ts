import { describe, expect, it } from 'vitest'

import { continueList, togglePrefix, toggleWrap, type TextEdit } from '@/lib/editors/markdown'

const apply = (text: string, edit: TextEdit) => ({
  text: text.slice(0, edit.from) + edit.insert + text.slice(edit.to),
  selected: (text.slice(0, edit.from) + edit.insert + text.slice(edit.to)).slice(edit.selectionStart, edit.selectionEnd),
})

describe('行内标记', () => {
  it('加上再去掉，文本与选区都还原', () => {
    const on = toggleWrap('a word b', 2, 6, '**', '文字')
    const first = apply('a word b', on)
    expect(first).toEqual({ text: 'a **word** b', selected: 'word' })
    expect(apply(first.text, toggleWrap(first.text, on.selectionStart, on.selectionEnd, '**', '文字'))).toEqual({ text: 'a word b', selected: 'word' })
  })
  it('没有选中文字时插入占位文字并选中', () => {
    expect(apply('', toggleWrap('', 0, 0, '`', '代码'))).toEqual({ text: '`代码`', selected: '代码' })
  })
  it('对已加粗的文字加斜体，不会拆掉加粗', () => {
    expect(apply('**x**', toggleWrap('**x**', 2, 3, '*', '')).text).toBe('***x***')
  })
})

describe('行级标记', () => {
  it('多行转列表、列表互转、再次点击取消', () => {
    const bullet = apply('甲\n乙', togglePrefix('甲\n乙', 0, 3, 'bullet')).text
    expect(bullet).toBe('- 甲\n- 乙')
    const ordered = apply(bullet, togglePrefix(bullet, 0, bullet.length, 'ordered')).text
    expect(ordered).toBe('1. 甲\n2. 乙')
    expect(apply(ordered, togglePrefix(ordered, 0, ordered.length, 'ordered')).text).toBe('甲\n乙')
    expect(apply('- [x] 甲', togglePrefix('- [x] 甲', 0, 0, 'bullet')).text).toBe('- 甲')
  })
  it('只影响光标所在行；文本以换行开头时也正确', () => {
    expect(apply('甲\n乙', togglePrefix('甲\n乙', 2, 2, 'quote')).text).toBe('甲\n> 乙')
    expect(apply('\n乙', togglePrefix('\n乙', 0, 0, 'h2')).text).toBe('## \n乙')
  })
})

describe('列表续行', () => {
  const enter = (text: string) => {
    const edit = continueList(text, text.length)
    return edit && apply(text, edit).text
  }
  it('续上标记、序号递增、已完成的任务续为未完成', () => {
    expect(enter('- 甲')).toBe('- 甲\n- ')
    expect(enter('  9. 甲')).toBe('  9. 甲\n  10. ')
    expect(enter('- [x] 甲')).toBe('- [x] 甲\n- [ ] ')
  })
  it('空项回车结束列表；普通文本交给浏览器', () => {
    expect(enter('- 甲\n- ')).toBe('- 甲\n')
    expect(enter('普通文本')).toBeNull()
  })
})
