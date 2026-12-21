'use client'

import { useEffect, useRef, useState } from 'react'

import { useInView } from '@/hooks/use-in-view'
import { useMotionEnabled } from '@/hooks/use-motion'
import { cn } from '@/lib/utils'

/**
 * 聚光卡片：指针位置以 CSS 变量 --spot-x / --spot-y 传给样式，由径向渐变绘制高光。
 * 只写 CSS 变量、不触发 React 重渲染。
 */
export function SpotlightCard({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <div
      ref={ref}
      className={cn('fx-spotlight', className)}
      onPointerMove={(event) => {
        const node = ref.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        node.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
        node.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
      }}
    >
      {children}
    </div>
  )
}

/** 3D 倾斜卡片：按指针相对中心的位置做透视旋转（最大 8°），触屏与减弱动效时不倾斜 */
export function TiltCard({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const motion = useMotionEnabled()

  const reset = () => {
    ref.current?.style.setProperty('--tilt-x', '0deg')
    ref.current?.style.setProperty('--tilt-y', '0deg')
  }

  return (
    <div
      ref={ref}
      className={cn('fx-tilt', className)}
      onPointerMove={(event) => {
        if (!motion || event.pointerType !== 'mouse') return
        const node = ref.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        const px = (event.clientX - rect.left) / rect.width - 0.5
        const py = (event.clientY - rect.top) / rect.height - 0.5
        node.style.setProperty('--tilt-x', `${(-py * 8).toFixed(2)}deg`)
        node.style.setProperty('--tilt-y', `${(px * 8).toFixed(2)}deg`)
      }}
      onPointerLeave={reset}
    >
      <div className="fx-tilt__inner">{children}</div>
    </div>
  )
}

/**
 * 打字机：进入视口后逐字显示，多条文案循环。
 * 读屏器始终读到完整的第一条文案；动效关闭时直接显示完整文字。
 */
export function Typewriter({ phrases, className }: { phrases: string[]; className?: string }) {
  const motion = useMotionEnabled()
  const [ref, inView] = useInView<HTMLSpanElement>({ once: false })
  const [index, setIndex] = useState(0)
  const [length, setLength] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const phrase = phrases[index % phrases.length] ?? ''

  useEffect(() => {
    if (!motion || !inView) return
    const done = !deleting && length === phrase.length
    const empty = deleting && length === 0
    const delay = done ? 1600 : empty ? 300 : deleting ? 30 : 70
    const timer = window.setTimeout(() => {
      if (done) setDeleting(true)
      else if (empty) {
        setDeleting(false)
        setIndex((value) => value + 1)
      } else setLength((value) => value + (deleting ? -1 : 1))
    }, delay)
    return () => window.clearTimeout(timer)
  }, [deleting, inView, length, motion, phrase.length])

  return (
    <span ref={ref} className={cn('fx-typewriter', className)}>
      <span className="sr-only">{phrases[0]}</span>
      <span aria-hidden="true">{motion ? phrase.slice(0, length) : phrase}</span>
      <span className="fx-typewriter__caret" aria-hidden="true" />
    </span>
  )
}
