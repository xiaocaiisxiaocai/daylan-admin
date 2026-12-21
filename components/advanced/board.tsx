'use client'

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { useI18n } from '@/components/providers/preferences-provider'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { cn } from '@/lib/utils'

export type KanbanCard = { id: string; title: string; column: string }
export type KanbanColumn = { id: string; title: string }

/**
 * 看板：桌面端拖拽卡片到其他列；每张卡片同时提供「移动到…」下拉，
 * 键盘、读屏与触屏用户无需拖拽即可完成同样操作。手机上列改为横向滑动。
 */
export function Kanban({
  columns,
  cards,
  onChange,
}: {
  columns: KanbanColumn[]
  cards: KanbanCard[]
  onChange: (cards: KanbanCard[]) => void
}) {
  const { t } = useI18n()
  const [over, setOver] = useState<string | null>(null)

  const moveCard = (id: string, column: string) => {
    onChange(cards.map((card) => (card.id === id ? { ...card, column } : card)))
    const title = columns.find((c) => c.id === column)?.title ?? column
    toast.success(t('adv.kanban.moved', { column: title }))
  }

  return (
    <div className="kanban">
      {columns.map((column) => {
        const list = cards.filter((card) => card.column === column.id)
        return (
          <section
            key={column.id}
            className="kanban__column"
            data-over={over === column.id || undefined}
            aria-labelledby={`kanban-${column.id}`}
            onDragOver={(event) => {
              event.preventDefault()
              setOver(column.id)
            }}
            onDragLeave={() => setOver((current) => (current === column.id ? null : current))}
            onDrop={(event) => {
              event.preventDefault()
              setOver(null)
              const id = event.dataTransfer.getData('text/plain')
              if (id && cards.find((card) => card.id === id)?.column !== column.id) moveCard(id, column.id)
            }}
          >
            <header className="kanban__header">
              <h3 id={`kanban-${column.id}`} className="kanban__title">
                {column.title}
              </h3>
              <span className="kanban__count tabular">{list.length}</span>
            </header>
            <ul className="kanban__list">
              {list.length ? (
                list.map((card) => (
                  <li
                    key={card.id}
                    className="kanban__card motion-lift"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/plain', card.id)
                      event.dataTransfer.effectAllowed = 'move'
                    }}
                  >
                    <span className="kanban__card-title">{card.title}</span>
                    <NativeSelect
                      size="sm"
                      value={card.column}
                      aria-label={`${t('adv.kanban.moveTo')} ${card.title}`}
                      className="kanban__move"
                      onChange={(event) => moveCard(card.id, event.target.value)}
                    >
                      {columns.map((option) => (
                        <NativeSelectOption key={option.id} value={option.id}>
                          {option.title}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </li>
                ))
              ) : (
                <li className="kanban__empty">{t('adv.kanban.empty')}</li>
              )}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

/**
 * 锚点目录（Scrollspy）：监听章节进入视口，高亮当前章节；点击平滑滚动。
 * container 为可滚动容器时传入其 ref，默认监听窗口滚动。
 */
export function Anchor({
  sections,
  containerRef,
  title,
}: {
  sections: { id: string; title: string }[]
  containerRef?: React.RefObject<HTMLElement | null>
  title: string
}) {
  const [active, setActive] = useState(sections[0]?.id)
  const visibleRef = useRef(new Set<string>())

  useEffect(() => {
    const root = containerRef?.current ?? null
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visibleRef.current.add(entry.target.id)
          else visibleRef.current.delete(entry.target.id)
        }
        const first = sections.find((section) => visibleRef.current.has(section.id))
        if (first) setActive(first.id)
      },
      { root, rootMargin: '0px 0px -60% 0px' },
    )
    for (const section of sections) {
      const node = document.getElementById(section.id)
      if (node) observer.observe(node)
    }
    return () => observer.disconnect()
  }, [containerRef, sections])

  return (
    <nav className="anchor" aria-label={title}>
      <p className="anchor__title">{title}</p>
      <ul className="anchor__list">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className={cn('anchor__link')}
              aria-current={active === section.id ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault()
                const reduced = document.documentElement.dataset.motion === 'reduced'
                const target = document.getElementById(section.id)
                const container = containerRef?.current
                if (target && container) {
                  container.scrollTo({ top: target.offsetTop - container.offsetTop, behavior: reduced ? 'auto' : 'smooth' })
                } else {
                  target?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
                }
                setActive(section.id)
              }}
            >
              {section.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
