'use client'

import { TriangleAlertIcon } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { useNow } from '@/components/datetime/live-clock'
import { Segmented } from '@/components/form-controls/segmented'
import { useI18n } from '@/components/providers/preferences-provider'
import {
  dependencyConflicts,
  fromDayNumber,
  headerSpans,
  moveTask,
  resizeTask,
  taskDays,
  timelineRange,
  toDayNumber,
  weekdayOf,
  type GanttTask,
} from '@/lib/gantt/timeline'

export type { GanttTask }

const SCALES = { day: 36, week: 16, month: 6 } as const
type Scale = keyof typeof SCALES

const ROW = 44
const BAR = 26

type Drag = { id: string; mode: 'move' | 'resize'; originX: number; days: number }

const applyDrag = (task: GanttTask, mode: Drag['mode'], days: number) => (mode === 'move' ? moveTask(task, days) : resizeTask(task, days))

/**
 * 甘特图：任务条、完成度、依赖连线、今日线，日 / 周 / 月三种刻度。
 *  - 指针：拖动任务条改期，拖右边缘改工期；松手才提交，Esc 放弃
 *  - 键盘：聚焦任务条后 ← → 改期，Shift + ← → 改工期，每一步都会播报新的日期
 *  - 依赖冲突只标红提示，不自动顺延：排期由人决定，悄悄改动其他任务更危险
 */
export function GanttChart({ tasks, onChange, label }: { tasks: GanttTask[]; onChange?: (tasks: GanttTask[]) => void; label: string }) {
  const { t, locale } = useI18n()
  const arrowId = useId()
  const [scale, setScale] = useState<Scale>('day')
  const [drag, setDrag] = useState<Drag | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const now = useNow(60_000)

  // 拖动期间时间轴范围保持不变，否则左边界会跟着任务移动，任务条看起来不跟手
  const range = useMemo(() => timelineRange(tasks), [tasks])
  const shown = drag ? tasks.map((task) => (task.id === drag.id ? applyDrag(task, drag.mode, drag.days) : task)) : tasks
  const conflicts = dependencyConflicts(shown)
  const px = SCALES[scale]
  const width = range.days * px
  const height = shown.length * ROW

  const day = (value: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(new Date(`${fromDayNumber(value)}T00:00:00Z`))
  const short = (date: string) => day(toDayNumber(date), { month: 'numeric', day: 'numeric' })
  const describe = (task: GanttTask) => t('kit.gantt.bar', { name: task.name, start: short(task.start), end: short(task.end), days: taskDays(task), progress: task.progress ?? 0 })

  const commit = (id: string, mode: Drag['mode'], days: number) => {
    const source = tasks.find((task) => task.id === id)
    if (!onChange || !source || !days) return
    const next = applyDrag(source, mode, days)
    onChange(tasks.map((task) => (task.id === id ? next : task)))
    setAnnouncement(describe(next))
  }

  const startDrag = (event: React.PointerEvent<HTMLElement>, id: string, mode: Drag['mode']) => {
    if (!onChange || event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ id, mode, originX: event.clientX, days: 0 })
  }
  const onPointerMove = (event: React.PointerEvent) => {
    if (drag) setDrag({ ...drag, days: Math.round((event.clientX - drag.originX) / px) })
  }
  const endDrag = () => {
    if (drag) commit(drag.id, drag.mode, drag.days)
    setDrag(null)
  }

  const onKeyDown = (event: React.KeyboardEvent, id: string) => {
    if (event.key === 'Escape' && drag) {
      event.preventDefault()
      setDrag(null)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      commit(id, event.shiftKey ? 'resize' : 'move', event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  const today = now === null ? null : toDayNumber(new Intl.DateTimeFormat('en-CA').format(new Date(now)))
  const showToday = today !== null && today >= range.start && today <= range.end

  // 首次显示与切换刻度时让今天出现在可视范围内；之后不再干预用户的滚动位置
  const scroller = useRef<HTMLDivElement>(null)
  const todayLeft = useRef<number | null>(null)
  useEffect(() => {
    todayLeft.current = showToday ? (today - range.start) * px : null
  })
  useEffect(() => {
    const element = scroller.current
    if (!element || !showToday || todayLeft.current === null) return
    const names = element.firstElementChild?.clientWidth ?? 0
    element.scrollLeft = todayLeft.current - (element.clientWidth - names) / 3
  }, [showToday, scale])
  const rowOf = new Map(shown.map((task, index) => [task.id, index]))
  const arrows = shown.flatMap((task, row) =>
    (task.dependencies ?? []).flatMap((id) => {
      const from = rowOf.get(id)
      const source = from === undefined ? undefined : shown[from]
      if (from === undefined || !source) return []
      const x1 = (toDayNumber(source.end) + 1 - range.start) * px
      const x2 = (toDayNumber(task.start) - range.start) * px
      const y1 = from * ROW + ROW / 2
      const y2 = row * ROW + ROW / 2
      const middle = y1 + (y2 > y1 ? ROW / 2 : -ROW / 2)
      // 空间足够走一折；间隔太窄或冲突时从两行之间绕行，避免线穿过任务条
      const path = x2 - x1 >= 14 ? `M${x1} ${y1}H${x1 + 7}V${y2}H${x2 - 2}` : `M${x1} ${y1}h7V${middle}H${x2 - 9}V${y2}h7`
      return [{ key: `${id}-${task.id}`, path, conflict: conflicts.get(task.id)?.some((dep) => dep.id === id) ?? false }]
    }),
  )

  return (
    <div className="gantt">
      <div className="gantt__toolbar">
        <Segmented aria-label={t('kit.gantt.scale')} value={scale} onChange={setScale} options={(['day', 'week', 'month'] as const).map((value) => ({ value, label: t(`kit.gantt.scales.${value}`) }))} />
        {conflicts.size ? (
          <p className="gantt__warning">
            <TriangleAlertIcon aria-hidden="true" />
            {t('kit.gantt.conflicts', { count: conflicts.size })}
          </p>
        ) : null}
      </div>

      <div ref={scroller} className="gantt__scroll" role="group" aria-label={label} tabIndex={0}>
        <div className="gantt__names" aria-hidden="true">
          <div className="gantt__corner">{t('kit.gantt.task')}</div>
          {shown.map((task) => (
            <div key={task.id} className="gantt__name" title={task.name} style={{ height: ROW }}>
              {task.name}
            </div>
          ))}
        </div>
        <div className="gantt__timeline" style={{ width }}>
          <div className="gantt__header" aria-hidden="true">
            <div className="gantt__header-row">
              {headerSpans(range, 'month').map((span) => (
                <span key={span.start} style={{ width: span.days * px }}>
                  {span.days * px > 56 ? day(span.start, { year: 'numeric', month: 'short' }) : null}
                </span>
              ))}
            </div>
            <div className="gantt__header-row">
              {headerSpans(range, scale === 'day' ? 'day' : 'week').map((span) => (
                <span key={span.start} style={{ width: span.days * px }}>
                  {span.days * px >= 32 ? day(span.start, scale === 'day' ? { day: 'numeric' } : { month: 'numeric', day: 'numeric' }) : null}
                </span>
              ))}
            </div>
          </div>

          <div className="gantt__body" style={{ height }} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={() => setDrag(null)}>
            {headerSpans(range, 'day').map(({ start }) =>
              weekdayOf(start) % 6 === 0 ? <span key={start} className="gantt__weekend" style={{ left: (start - range.start) * px, width: px }} /> : null,
            )}
            {shown.map((task, index) => (
              <span key={task.id} className="gantt__line" style={{ top: (index + 1) * ROW }} />
            ))}
            <svg className="gantt__arrows" width={width} height={height} aria-hidden="true">
              <defs>
                <marker id={arrowId} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0 0L6 3L0 6z" fill="context-stroke" />
                </marker>
              </defs>
              {arrows.map((arrow) => (
                <path key={arrow.key} d={arrow.path} data-conflict={arrow.conflict || undefined} markerEnd={`url(#${arrowId})`} />
              ))}
            </svg>
            {showToday ? <span className="gantt__today" style={{ left: (today - range.start + 0.5) * px }} title={t('kit.gantt.today')} /> : null}

            {shown.map((task, index) => {
              const barWidth = taskDays(task) * px
              const conflict = conflicts.get(task.id)
              const text = conflict ? `${describe(task)} ${t('kit.gantt.conflictWith', { name: conflict.map((dep) => dep.name).join('、') })}` : describe(task)
              return (
                <div
                  key={task.id}
                  role={onChange ? 'button' : 'img'}
                  tabIndex={onChange ? 0 : undefined}
                  aria-label={text}
                  aria-roledescription={onChange ? t('kit.gantt.role') : undefined}
                  title={text}
                  className="gantt__bar"
                  data-editable={Boolean(onChange) || undefined}
                  data-dragging={drag?.id === task.id || undefined}
                  data-conflict={Boolean(conflict) || undefined}
                  style={{ left: (toDayNumber(task.start) - range.start) * px, top: index * ROW + (ROW - BAR) / 2, width: barWidth, height: BAR }}
                  onPointerDown={(event) => startDrag(event, task.id, 'move')}
                  onKeyDown={(event) => onKeyDown(event, task.id)}
                >
                  <span className="gantt__progress" style={{ width: `${Math.min(100, Math.max(0, task.progress ?? 0))}%` }} />
                  {barWidth > 48 ? <span className="gantt__percent tabular">{task.progress ?? 0}%</span> : null}
                  {onChange ? <span className="gantt__resize" onPointerDown={(event) => startDrag(event, task.id, 'resize')} /> : null}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  )
}
