'use client'

import { useEffect, useRef, useState } from 'react'

import { useInView } from '@/hooks/use-in-view'
import { useMotionEnabled } from '@/hooks/use-motion'
import { animationProgress } from '@/lib/ui/animation'

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

/**
 * 数字滚动：进入视口后从上一个值缓动到目标值。
 * - SSR 与首帧直接输出最终值（无动效环境、爬虫、截图都拿到正确数字）
 * - 读屏器只读隐藏的最终值，动画中的数字 aria-hidden，不会逐帧播报
 * - 动效关闭时直接显示目标值
 */
export function AnimatedNumber({
  value,
  format = (n) => String(Math.round(n)),
  duration = 900,
  className,
}: {
  value: number
  format?: (value: number) => string
  duration?: number
  className?: string
}) {
  const motion = useMotionEnabled()
  const [ref, inView] = useInView<HTMLSpanElement>()
  const [display, setDisplay] = useState(value)
  const fromRef = useRef(0)

  useEffect(() => {
    if (!motion || !inView) {
      setDisplay(value)
      return
    }
    const from = fromRef.current
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const progress = animationProgress(now, start, duration)
      setDisplay(from + (value - from) * easeOutCubic(progress))
      if (progress < 1) frame = requestAnimationFrame(tick)
      else fromRef.current = value
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, motion, inView, duration])

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden="true" className="tabular">
        {format(display)}
      </span>
    </span>
  )
}
