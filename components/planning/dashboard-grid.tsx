'use client'

import { GripVerticalIcon, MoveDiagonal2Icon } from 'lucide-react'
import { useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { moveItem, resizeItem, stepItem, type Direction, type GridItem } from '@/lib/layout/grid'

export type DashboardWidget = { id: string; title: string; content: React.ReactNode }

const ARROWS: Record<string, Direction> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }

type Drag = { id: string; mode: 'move' | 'resize'; originX: number; originY: number; origin: GridItem[] }

/**
 * 可拖拽的仪表盘布局：卡片按栅格移动与缩放，自动让位、向上收紧。
 *  - 指针：拖标题栏的手柄移动，拖右下角缩放；Esc 还原
 *  - 键盘：聚焦手柄用方向键移动，聚焦右下角用方向键缩放
 *  - 窄容器（< 640px）改为单列依次排列并隐藏手柄：手机上精细拖拽不可靠，也容易误触
 * 布局受控，保存由调用方决定；读取已保存的布局先经过 restoreLayout()，不要直接信任。
 */
export function DashboardGrid({
  widgets,
  layout,
  onLayoutChange,
  editable = false,
  cols = 12,
  rowHeight = 64,
}: {
  widgets: DashboardWidget[]
  layout: GridItem[]
  onLayoutChange: (layout: GridItem[]) => void
  editable?: boolean
  cols?: number
  rowHeight?: number
}) {
  const { t } = useI18n()
  const root = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const announce = (next: GridItem[], id: string) => {
    const item = next.find((entry) => entry.id === id)
    const title = widgets.find((widget) => widget.id === id)?.title ?? ''
    if (item) setAnnouncement(t('kit.grid.position', { title, column: item.x + 1, row: item.y + 1, w: item.w, h: item.h }))
  }

  const startDrag = (event: React.PointerEvent<HTMLElement>, id: string, mode: Drag['mode']) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ id, mode, originX: event.clientX, originY: event.clientY, origin: layout })
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const element = root.current
    const source = drag?.origin.find((item) => item.id === drag.id)
    if (!drag || !source || !element) return
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0
    const dx = Math.round((event.clientX - drag.originX) / ((element.clientWidth + gap) / cols))
    const dy = Math.round((event.clientY - drag.originY) / (rowHeight + gap))
    // 每次都从拖动开始时的布局推算，拖过去再拖回来能完全还原
    onLayoutChange(
      drag.mode === 'move' ? moveItem(drag.origin, drag.id, source.x + dx, source.y + dy, cols) : resizeItem(drag.origin, drag.id, source.w + dx, source.h + dy, cols),
    )
  }

  const endDrag = () => {
    if (drag) announce(layout, drag.id)
    setDrag(null)
  }

  const onKeyDown = (event: React.KeyboardEvent, item: GridItem, mode: Drag['mode']) => {
    if (event.key === 'Escape' && drag) {
      event.preventDefault()
      onLayoutChange(drag.origin)
      setDrag(null)
      return
    }
    const direction = ARROWS[event.key]
    if (!direction || drag) return
    event.preventDefault()
    const sign = direction === 'left' || direction === 'up' ? -1 : 1
    const horizontal = direction === 'left' || direction === 'right'
    const next =
      mode === 'move'
        ? stepItem(layout, item.id, direction, cols)
        : resizeItem(layout, item.id, item.w + (horizontal ? sign : 0), item.h + (horizontal ? 0 : sign), cols)
    onLayoutChange(next)
    announce(next, item.id)
  }

  const ordered = [...layout].sort((a, b) => a.y - b.y || a.x - b.x)

  return (
    <div className="dash-grid-wrap">
      <div
        ref={root}
        className="dash-grid"
        data-editable={editable || undefined}
        style={{ '--dash-cols': cols, '--dash-row': `${rowHeight}px` } as React.CSSProperties}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {/* 浏览时按视觉顺序渲染，Tab 顺序与看到的一致；编辑时保持 DOM 顺序不变：
            移动 DOM 节点会让正在拖动的手柄丢失指针捕获与焦点，拖到一半就中断 */}
        {(editable ? layout : ordered)
          .map((item) => {
            const widget = widgets.find((entry) => entry.id === item.id)
            if (!widget) return null
            return (
              <section
                key={item.id}
                className="dash-grid__item"
                aria-label={widget.title}
                data-dragging={drag?.id === item.id || undefined}
                style={{ '--x': item.x + 1, '--y': item.y + 1, '--w': item.w, '--h': item.h, '--order': ordered.indexOf(item) } as React.CSSProperties}
              >
                <header className="dash-grid__header">
                  <h3 className="dash-grid__title" title={widget.title}>
                    {widget.title}
                  </h3>
                  {editable ? (
                    <button
                      type="button"
                      className="dash-grid__handle"
                      aria-label={t('kit.grid.move', { title: widget.title })}
                      onPointerDown={(event) => startDrag(event, item.id, 'move')}
                      onKeyDown={(event) => onKeyDown(event, item, 'move')}
                    >
                      <GripVerticalIcon aria-hidden="true" />
                    </button>
                  ) : null}
                </header>
                <div className="dash-grid__content">{widget.content}</div>
                {editable ? (
                  <button
                    type="button"
                    className="dash-grid__resize"
                    aria-label={t('kit.grid.resize', { title: widget.title })}
                    onPointerDown={(event) => startDrag(event, item.id, 'resize')}
                    onKeyDown={(event) => onKeyDown(event, item, 'resize')}
                  >
                    <MoveDiagonal2Icon aria-hidden="true" />
                  </button>
                ) : null}
              </section>
            )
          })}
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  )
}
