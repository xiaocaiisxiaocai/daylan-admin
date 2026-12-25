import { describe, expect, it } from 'vitest'

import { compact, moveItem, overlaps, resizeItem, restoreLayout, stepItem, type GridItem } from '@/lib/layout/grid'

const COLS = 12
const base: GridItem[] = [
  { id: 'a', x: 0, y: 0, w: 6, h: 2 },
  { id: 'b', x: 6, y: 0, w: 6, h: 2 },
  { id: 'c', x: 0, y: 2, w: 12, h: 3, minW: 4, minH: 2 },
]
const at = (layout: GridItem[], id: string) => layout.find((item) => item.id === id) as GridItem

function expectValid(layout: GridItem[]) {
  for (const item of layout) {
    expect(item.x).toBeGreaterThanOrEqual(0)
    expect(item.y).toBeGreaterThanOrEqual(0)
    expect(item.x + item.w).toBeLessThanOrEqual(COLS)
    expect(layout.some((other) => overlaps(item, other))).toBe(false)
  }
  expect(compact(layout)).toEqual(layout)
}

describe('仪表盘栅格布局', () => {
  it('左右互换：被覆盖的项让位，顺序稳定', () => {
    const next = moveItem(base, 'a', 6, 0, COLS)
    expectValid(next)
    expect(at(next, 'a')).toMatchObject({ x: 6, y: 0 })
    expect(next.map((item) => item.id)).toEqual(['a', 'b', 'c'])
  })
  it('整行向下拖过相邻项后上下互换', () => {
    const rows: GridItem[] = [
      { id: 'a', x: 0, y: 0, w: 12, h: 2 },
      { id: 'b', x: 0, y: 2, w: 12, h: 2 },
    ]
    const next = moveItem(rows, 'a', 0, 2, COLS)
    expect(at(next, 'b').y).toBe(0)
    expect(at(next, 'a').y).toBe(2)
  })
  it('调整大小受最小尺寸与列数限制', () => {
    expect(at(resizeItem(base, 'c', 1, 1, COLS), 'c')).toMatchObject({ w: 4, h: 2 })
    expect(at(resizeItem(base, 'b', 99, 2, COLS), 'b').w).toBe(6)
  })
  it('键盘下移一定产生位移，并能移回来；到底后不变', () => {
    const down = stepItem(base, 'a', 'down', COLS)
    expectValid(down)
    expect(at(down, 'a').y).toBeGreaterThan(0)
    expect(at(stepItem(down, 'a', 'up', COLS), 'a').y).toBe(0)
    expect(stepItem(base, 'c', 'down', COLS)).toEqual(base)
  })
  it('任意操作序列后布局始终合法', () => {
    let seed = 7
    const random = (max: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % max
    let layout = base
    for (let i = 0; i < 300; i++) {
      const id = ['a', 'b', 'c'][random(3)] as string
      layout = random(2) ? moveItem(layout, id, random(14) - 1, random(9) - 1, COLS) : resizeItem(layout, id, random(14), random(6), COLS)
      expectValid(layout)
    }
  })
  it('还原保存的布局：脏数据修正，新增组件用默认值，已删除组件丢弃', () => {
    for (const saved of [null, 'x', {}, [null, 1], [{ id: 'a', x: 'NaN' }]]) expect(restoreLayout(saved, base, COLS)).toEqual(base)
    const next = restoreLayout([{ id: 'a', x: 99, y: -5, w: 50, h: 0 }, { id: 'gone', x: 0, y: 0, w: 1, h: 1 }], base, COLS)
    expect(next.map((item) => item.id)).toEqual(['a', 'b', 'c'])
    expect(at(next, 'a')).toMatchObject({ x: 0, w: 12, h: 1 })
    expectValid(next)
  })
})
