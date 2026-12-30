import { describe, expect, it } from 'vitest'

import { checkState, tabStop, toggleChecked, type TreeNode } from '@/lib/ui/tree'

const a: TreeNode = { id: 'a', label: 'a' }
const b: TreeNode = { id: 'b', label: 'b' }
const mid: TreeNode = { id: 'mid', label: 'mid', children: [a, b] }
const c: TreeNode = { id: 'c', label: 'c', children: [] }
const root: TreeNode = { id: 'root', label: 'root', children: [mid, c] }
const toggle = (checked: string[], node: TreeNode) => toggleChecked([root], new Set(checked), node).sort()

describe('checkState', () => {
  it('只看叶子：只存叶子与父子都存显示一致', () => {
    expect(checkState(root, new Set(['a', 'b', 'c']))).toBe(true)
    expect(checkState(root, new Set(['a', 'b', 'c', 'mid', 'root']))).toBe(true)
    expect(checkState(root, new Set(['a', 'b']))).toBe('mixed')
    expect(checkState(mid, new Set(['mid']))).toBe(false)
  })
})

describe('toggleChecked', () => {
  it('勾选父节点级联子孙，再次切换全部取消', () => {
    expect(toggle([], root)).toEqual(['a', 'b', 'c', 'mid', 'root'])
    expect(toggle(['a', 'b', 'c', 'mid', 'root'], root)).toEqual([])
    expect(toggle(['a'], mid)).toEqual(['a', 'b', 'mid'])
  })
  it('逐个勾满叶子时补上父节点；取消一个叶子时移除全部祖先', () => {
    expect(toggle(['a'], b)).toEqual(['a', 'b', 'mid'])
    expect(toggle(['a', 'b', 'c', 'mid', 'root'], a)).toEqual(['b', 'c'])
  })
  it('保留不在树里的 id', () => {
    expect(toggle(['other'], a)).toEqual(['a', 'other'])
  })
})

describe('tabStop', () => {
  it('上次聚焦的节点不可见时退回第一个', () => {
    expect(tabStop(['x', 'y'], 'y')).toBe('y')
    expect(tabStop(['x', 'y'], 'gone')).toBe('x')
    expect(tabStop(['x', 'y'], null)).toBe('x')
    expect(tabStop([], 'x')).toBeNull()
  })
})
