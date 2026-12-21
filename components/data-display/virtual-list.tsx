'use client'

import { useRef, useState } from 'react'

import { getVisibleRange } from '@/lib/ui/layout'

/**
 * 虚拟列表：上万条数据也只渲染可见的十几行。
 * 每行高度固定（itemHeight），容器高度固定（height）并可滚动、可聚焦。
 * 读屏器通过 aria-setsize / aria-posinset 知道这是第几项、共多少项，而不是只看到被渲染出来的那几行。
 */
export function VirtualList<T>({
  items,
  itemHeight,
  height,
  label,
  renderItem,
  getKey,
}: {
  items: T[]
  itemHeight: number
  height: number
  label: string
  renderItem: (item: T, index: number) => React.ReactNode
  getKey: (item: T, index: number) => string
}) {
  const [scrollTop, setScrollTop] = useState(0)
  const frame = useRef(0)
  const { start, end } = getVisibleRange({ scrollTop, viewportHeight: height, itemHeight, total: items.length })

  return (
    <div
      role="list"
      aria-label={label}
      tabIndex={0}
      className="virtual-list"
      style={{ height }}
      onScroll={(event) => {
        // 合并到一帧内更新，快速滚动时不会每个 scroll 事件都重渲染
        const top = event.currentTarget.scrollTop
        cancelAnimationFrame(frame.current)
        frame.current = requestAnimationFrame(() => setScrollTop(top))
      }}
    >
      <div className="virtual-list__spacer" style={{ height: items.length * itemHeight }}>
        {items.slice(start, end).map((item, offset) => {
          const index = start + offset
          return (
            <div
              key={getKey(item, index)}
              role="listitem"
              aria-setsize={items.length}
              aria-posinset={index + 1}
              className="virtual-list__item"
              style={{ height: itemHeight, transform: `translateY(${index * itemHeight}px)` }}
            >
              {renderItem(item, index)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
