'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useMotionEnabled } from '@/hooks/use-motion'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { placeTooltip, type Rect, type Side } from '@/lib/ui/layout'

export type TourStep = {
  /** 目标元素的 CSS 选择器；省略或找不到时，气泡居中显示 */
  target?: string
  title: string
  description: string
  side?: Side
}

const SPOTLIGHT_PADDING = 6

/**
 * 新手引导漫游：高亮页面上的某个元素并在旁边显示说明，逐步引导。
 *  - 目标元素被「挖洞」高亮，其余区域变暗；用户只能在气泡内操作，Esc 退出，← → 切换步骤
 *  - 气泡是 role="dialog"，打开时焦点进入、关闭后回到触发处；Tab 被限制在气泡内
 *  - 窗口缩放 / 滚动时位置实时更新；目标不在视口内时自动滚到视口中央
 */
export function Tour({
  steps,
  open,
  onClose,
  onFinish,
}: {
  steps: TourStep[]
  open: boolean
  onClose: () => void
  onFinish?: () => void
}) {
  const { t } = useI18n()
  const motion = useMotionEnabled()
  const titleId = useId()
  const card = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const [index, setIndex] = useState(0)
  const [target, setTarget] = useState<Rect | null>(null)
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)
  const step = steps[index]

  const measure = useCallback(() => {
    const element = step?.target ? document.querySelector<HTMLElement>(step.target) : null
    const cardBox = card.current?.getBoundingClientRect()
    const viewport = { width: window.innerWidth, height: window.innerHeight }
    const size = { width: cardBox?.width ?? 320, height: cardBox?.height ?? 160 }
    if (!element) {
      setTarget(null)
      setPosition({ top: Math.max(8, (viewport.height - size.height) / 2), left: Math.max(8, (viewport.width - size.width) / 2) })
      return
    }
    const box = element.getBoundingClientRect()
    const rect = { top: box.top - SPOTLIGHT_PADDING, left: box.left - SPOTLIGHT_PADDING, width: box.width + SPOTLIGHT_PADDING * 2, height: box.height + SPOTLIGHT_PADDING * 2 }
    setTarget(rect)
    const { top, left } = placeTooltip(rect, size, viewport, { preferred: step?.side ?? 'bottom' })
    setPosition({ top, left })
  }, [step])

  // 打开 / 切换步骤：先把目标滚进视口，再测量位置
  useLayoutEffect(() => {
    if (!open) return
    const element = step?.target ? document.querySelector<HTMLElement>(step.target) : null
    element?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: motion ? 'smooth' : 'auto' })
    measure()
    // 平滑滚动结束后再校正一次
    const timer = setTimeout(measure, motion ? 350 : 0)
    return () => clearTimeout(timer)
  }, [open, step, measure, motion])

  useEffect(() => {
    if (!open) return
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open, measure])

  // 焦点：打开时记住来源并移入气泡，关闭时归还
  useEffect(() => {
    if (!open) return
    returnFocus.current = document.activeElement as HTMLElement | null
    setIndex(0)
    return () => returnFocus.current?.focus()
  }, [open])

  useEffect(() => {
    if (open) card.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [open, index])

  if (!open || !step || typeof document === 'undefined') return null

  const last = index === steps.length - 1
  const next = () => (last ? (onFinish?.(), onClose()) : setIndex((value) => value + 1))
  const prev = () => setIndex((value) => Math.max(0, value - 1))

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
    } else if (event.key === 'ArrowRight') next()
    else if (event.key === 'ArrowLeft') prev()
    else if (event.key === 'Tab') {
      const focusable = card.current?.querySelectorAll<HTMLElement>('button:not([disabled])')
      if (!focusable?.length) return
      const first = focusable[0]
      const final = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        final?.focus()
      } else if (!event.shiftKey && document.activeElement === final) {
        event.preventDefault()
        first?.focus()
      }
    }
  }

  return createPortal(
    <div className="tour" onKeyDown={onKeyDown}>
      {/* 透明遮罩：拦截对页面其他区域的点击 */}
      <div className="tour__shield" aria-hidden="true" />
      {target ? (
        <div
          className="tour__spotlight"
          aria-hidden="true"
          style={{ top: target.top, left: target.left, width: target.width, height: target.height }}
        />
      ) : (
        <div className="tour__dim" aria-hidden="true" />
      )}
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="tour__card"
        style={{ top: position?.top ?? -9999, left: position?.left ?? -9999 }}
      >
        <p className="tour__progress tabular" aria-live="polite">
          {t('extras.tour.progress', { current: index + 1, total: steps.length })}
        </p>
        <h2 id={titleId} className="tour__title">
          {step.title}
        </h2>
        <p className="tour__desc">{step.description}</p>
        <div className="tour__actions">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t('extras.tour.skip')}
          </Button>
          <div className="tour__nav">
            {index > 0 ? (
              <Button variant="outline" size="sm" onClick={prev}>
                {t('extras.tour.prev')}
              </Button>
            ) : null}
            <Button size="sm" onClick={next} data-autofocus>
              {last ? t('extras.tour.done') : t('extras.tour.next')}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
