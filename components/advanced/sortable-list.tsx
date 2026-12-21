'use client'

import { GripVerticalIcon } from 'lucide-react'
import { useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'

export type SortableItem = { id: string; label: string }

function move<T>(list: T[], from: number, to: number) {
  const next = [...list]
  const [item] = next.splice(from, 1)
  if (item !== undefined) next.splice(to, 0, item)
  return next
}

/**
 * 拖拽排序
 * - 指针：按住手柄拖动（鼠标与触屏统一使用 Pointer Events，不依赖 HTML5 DnD，移动端可用）
 * - 键盘：聚焦手柄按空格拿起，↑↓ 移动，空格放下，Esc 取消；每一步通过 aria-live 播报
 */
export function SortableList({ items, onChange }: { items: SortableItem[]; onChange: (items: SortableItem[]) => void }) {
  const { t } = useI18n()
  const [grabbed, setGrabbed] = useState<{ id: string; origin: SortableItem[] } | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const listRef = useRef<HTMLOListElement>(null)

  const onKeyDown = (event: React.KeyboardEvent, item: SortableItem, index: number) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      if (grabbed) {
        setGrabbed(null)
        setAnnouncement(t('adv.sortable.dropped', { label: item.label, position: index + 1 }))
      } else {
        setGrabbed({ id: item.id, origin: items })
        setAnnouncement(t('adv.sortable.grabbed', { label: item.label }))
      }
    } else if (grabbed && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault()
      const to = Math.min(items.length - 1, Math.max(0, index + (event.key === 'ArrowUp' ? -1 : 1)))
      if (to === index) return
      onChange(move(items, index, to))
      setAnnouncement(t('adv.sortable.moved', { label: item.label, position: to + 1 }))
      // 列表重排后焦点跟随被移动的项
      requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-handle="${item.id}"]`)?.focus())
    } else if (grabbed && event.key === 'Escape') {
      event.preventDefault()
      onChange(grabbed.origin)
      setGrabbed(null)
      setAnnouncement(t('adv.sortable.cancelled'))
    }
  }

  const onPointerDown = (event: React.PointerEvent, item: SortableItem) => {
    // 不能 preventDefault：会阻止手柄获得焦点，键盘排序就失效了。防选中文字由 .sortable 的 select-none 负责
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    setDragId(item.id)
  }

  const onPointerMove = (event: React.PointerEvent) => {
    if (!dragId || !listRef.current) return
    const rows = [...listRef.current.querySelectorAll<HTMLElement>('[data-sortable-row]')]
    const from = items.findIndex((item) => item.id === dragId)
    const to = rows.findIndex((row) => {
      const rect = row.getBoundingClientRect()
      return event.clientY < rect.top + rect.height / 2
    })
    const target = to === -1 ? items.length - 1 : to > from ? to - 1 : to
    if (target !== from && target >= 0) onChange(move(items, from, target))
  }

  const onPointerUp = () => {
    if (!dragId) return
    const index = items.findIndex((item) => item.id === dragId)
    const item = items[index]
    if (item) setAnnouncement(t('adv.sortable.dropped', { label: item.label, position: index + 1 }))
    setDragId(null)
  }

  return (
    <>
      <ol ref={listRef} className="sortable" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        {items.map((item, index) => (
          <li
            key={item.id}
            data-sortable-row
            className="sortable__item"
            data-dragging={dragId === item.id || grabbed?.id === item.id || undefined}
          >
            <button
              type="button"
              data-handle={item.id}
              className="sortable__handle"
              aria-label={t('adv.sortable.handle', { label: item.label })}
              aria-pressed={grabbed?.id === item.id}
              onKeyDown={(event) => onKeyDown(event, item, index)}
              onPointerDown={(event) => onPointerDown(event, item)}
              onBlur={() => grabbed?.id === item.id && setGrabbed(null)}
            >
              <GripVerticalIcon aria-hidden="true" />
            </button>
            <span className="sortable__index tabular" aria-hidden="true">
              {index + 1}
            </span>
            <span className="sortable__label">{item.label}</span>
          </li>
        ))}
      </ol>
      <p className="sr-only" aria-live="assertive">
        {announcement}
      </p>
    </>
  )
}
