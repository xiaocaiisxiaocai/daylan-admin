/**
 * 界面布局计算（纯函数）：虚拟列表窗口、引导气泡定位
 */

/**
 * 虚拟列表：只渲染可见区域及前后各 overscan 行。
 * 返回 [start, end) 半开区间；total 为 0 时返回空区间。
 */
export function getVisibleRange({
  scrollTop,
  viewportHeight,
  itemHeight,
  total,
  overscan = 4,
}: {
  scrollTop: number
  viewportHeight: number
  itemHeight: number
  total: number
  overscan?: number
}): { start: number; end: number } {
  if (total <= 0 || itemHeight <= 0) return { start: 0, end: 0 }
  const first = Math.floor(Math.max(0, scrollTop) / itemHeight)
  const last = Math.ceil((Math.max(0, scrollTop) + viewportHeight) / itemHeight)
  return { start: Math.max(0, first - overscan), end: Math.min(total, last + overscan) }
}

export type Rect = { top: number; left: number; width: number; height: number }
export type Side = 'top' | 'bottom' | 'left' | 'right'

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

/**
 * 引导气泡定位：优先放在 preferred 一侧；放不下时翻到对侧；两侧都放不下就选空间更大的一侧。
 * 最终坐标被限制在视口内（留 margin 边距），保证气泡永远完整可见。
 */
export function placeTooltip(
  target: Rect,
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  { preferred = 'bottom', gap = 12, margin = 8 }: { preferred?: Side; gap?: number; margin?: number } = {},
): { top: number; left: number; side: Side } {
  const room: Record<Side, number> = {
    top: target.top - margin,
    bottom: viewport.height - (target.top + target.height) - margin,
    left: target.left - margin,
    right: viewport.width - (target.left + target.width) - margin,
  }
  const need = (side: Side) => (side === 'top' || side === 'bottom' ? size.height : size.width) + gap

  let side = preferred
  if (room[side] < need(side)) {
    const opposite = OPPOSITE[side]
    side = room[opposite] >= need(opposite) || room[opposite] > room[side] ? opposite : side
  }

  let top: number
  let left: number
  if (side === 'top' || side === 'bottom') {
    top = side === 'bottom' ? target.top + target.height + gap : target.top - size.height - gap
    left = target.left + target.width / 2 - size.width / 2
  } else {
    left = side === 'right' ? target.left + target.width + gap : target.left - size.width - gap
    top = target.top + target.height / 2 - size.height / 2
  }

  return {
    side,
    top: Math.min(Math.max(top, margin), Math.max(margin, viewport.height - size.height - margin)),
    left: Math.min(Math.max(left, margin), Math.max(margin, viewport.width - size.width - margin)),
  }
}
