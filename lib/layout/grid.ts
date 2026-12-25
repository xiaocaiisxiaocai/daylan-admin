/**
 * 仪表盘栅格布局（纯函数）
 * ------------------------------------------------------------------
 * 坐标单位是「格」：x / w 按列，y / h 按行。约束始终成立：互不重叠、不越界、向上收紧不留空洞。
 */

export type GridItem = { id: string; x: number; y: number; w: number; h: number; minW?: number; minH?: number }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const byPosition = (a: GridItem, b: GridItem) => a.y - b.y || a.x - b.x

export function overlaps(a: GridItem, b: GridItem) {
  return a.id !== b.id && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

const isFree = (item: GridItem, placed: readonly GridItem[]) => !placed.some((other) => overlaps(item, other))

/** 依次把每一项上移到不能再移为止；保持传入顺序，便于 React 以稳定顺序渲染 */
export function compact(layout: readonly GridItem[]): GridItem[] {
  const placed: GridItem[] = []
  for (const source of [...layout].sort(byPosition)) {
    const item = { ...source }
    while (!isFree(item, placed)) item.y++
    while (item.y > 0 && isFree({ ...item, y: item.y - 1 }, placed)) item.y--
    placed.push(item)
  }
  return layout.map(({ id }) => placed.find((item) => item.id === id) as GridItem)
}

/** 先固定被操作的项，再为其余项让位：优先挪到它上方的空位（拖过一半即可互换），放不下才往下推 */
function settle(layout: readonly GridItem[], active: GridItem): GridItem[] {
  const placed: GridItem[] = [active]
  for (const source of layout.filter((item) => item.id !== active.id).sort(byPosition)) {
    const item = { ...source }
    if (overlaps(item, active)) {
      const above = { ...item, y: Math.max(0, active.y - item.h) }
      if (isFree(above, placed)) item.y = above.y
    }
    while (!isFree(item, placed)) item.y++
    placed.push(item)
  }
  return compact(layout.map(({ id }) => placed.find((item) => item.id === id) as GridItem))
}

export function moveItem(layout: readonly GridItem[], id: string, x: number, y: number, cols: number): GridItem[] {
  const item = layout.find((entry) => entry.id === id)
  if (!item) return [...layout]
  return settle(layout, { ...item, x: clamp(x, 0, cols - item.w), y: Math.max(0, y) })
}

export function resizeItem(layout: readonly GridItem[], id: string, w: number, h: number, cols: number): GridItem[] {
  const item = layout.find((entry) => entry.id === id)
  if (!item) return [...layout]
  return settle(layout, {
    ...item,
    w: clamp(w, item.minW ?? 1, cols - item.x),
    h: Math.max(item.minH ?? 1, h),
  })
}

export type Direction = 'left' | 'right' | 'up' | 'down'

/**
 * 键盘移动一步。纵向要连续试探：下移一格后会被「向上收紧」弹回原位，
 * 必须越过相邻项才算真正移动，否则按 ↓ 看起来毫无反应。
 */
export function stepItem(layout: readonly GridItem[], id: string, direction: Direction, cols: number): GridItem[] {
  const item = layout.find((entry) => entry.id === id)
  if (!item) return [...layout]
  if (direction === 'left' || direction === 'right') {
    return moveItem(layout, id, item.x + (direction === 'left' ? -1 : 1), item.y, cols)
  }
  const sign = direction === 'up' ? -1 : 1
  const rows = Math.max(...layout.map((entry) => entry.y + entry.h))
  for (let distance = 1; distance <= rows; distance++) {
    const next = moveItem(layout, id, item.x, item.y + sign * distance, cols)
    const moved = next.find((entry) => entry.id === id)
    if (moved && Math.sign(moved.y - item.y) === sign) return next
  }
  return [...layout]
}

/**
 * 还原已保存的布局：来自本机存储或接口的数据不可信，且组件会随版本增减。
 * 以默认布局的 id 与最小尺寸为准：缺失的项用默认值，多余的丢弃，非法数字与越界值修正。
 */
export function restoreLayout(saved: unknown, defaults: readonly GridItem[], cols: number): GridItem[] {
  const entries = Array.isArray(saved) ? (saved as unknown[]) : []
  return compact(
    defaults.map((fallback) => {
      const found = entries.find((entry) => (entry as { id?: unknown } | null)?.id === fallback.id) as Partial<GridItem> | undefined
      if (!found || ![found.x, found.y, found.w, found.h].every((value) => Number.isInteger(value))) return { ...fallback }
      const w = clamp(found.w as number, fallback.minW ?? 1, cols)
      return {
        ...fallback,
        w,
        h: clamp(found.h as number, fallback.minH ?? 1, 50),
        x: clamp(found.x as number, 0, cols - w),
        y: clamp(found.y as number, 0, 1000),
      }
    }),
  )
}
