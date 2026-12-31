import { describe, expect, it } from 'vitest'

import { completeColumnOrder } from '@/lib/table/column-order'
import { sumBy } from '@/lib/table/summary'

describe('completeColumnOrder', () => {
  const natural = ['select', 'detail', 'id', 'name', 'actions']

  it('没有保存过顺序时返回空，由表格使用默认顺序', () => {
    expect(completeColumnOrder([], natural)).toEqual([])
  })
  it('保存之后新增的列放回原本的前一列之后，不会跑到操作列后面', () => {
    expect(completeColumnOrder(['select', 'name', 'id', 'actions'], natural)).toEqual(['select', 'detail', 'name', 'id', 'actions'])
    expect(completeColumnOrder(['name', 'id', 'actions'], natural)).toEqual(['select', 'detail', 'name', 'id', 'actions'])
  })
  it('连续新增多列时保持它们之间的顺序；已删除的列去掉', () => {
    expect(completeColumnOrder(['id', 'removed', 'select'], natural)).toEqual(['id', 'name', 'actions', 'select', 'detail'])
  })
  it('顺序完整时不变', () => {
    const saved = ['select', 'detail', 'name', 'id', 'actions']
    expect(completeColumnOrder(saved, natural)).toEqual(saved)
  })
})

describe('sumBy', () => {
  const sum = (values: (number | null | undefined)[]) => sumBy(values, (value) => value)

  it('去掉浮点误差', () => {
    expect(sum([0.1, 0.2])).toBe(0.3)
    expect(sum([19.99, 5.01, 0.07])).toBe(25.07)
    expect(sum(Array.from({ length: 1000 }, () => 0.01))).toBe(10)
  })
  it('空值跳过，负数照常相加，没有数据时为 0', () => {
    expect(sum([1, null, undefined, -3])).toBe(-2)
    expect(sum([])).toBe(0)
  })
  it('大额整数不丢精度', () => {
    expect(sum([99_999_999_999_999, 1])).toBe(100_000_000_000_000)
    expect(sum([1_234_567_890_123_456, 1])).toBe(1_234_567_890_123_457)
  })
})
