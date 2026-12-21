'use client'

import { useEffect, useRef } from 'react'

import { useInView } from '@/hooks/use-in-view'
import { useMotionEnabled } from '@/hooks/use-motion'

export type Draw2D = (frame: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  time: number
  delta: number
  pointer: { x: number; y: number; active: boolean }
}) => void

/**
 * Canvas 2D 特效的公共循环：
 * - 按设备像素比缩放画布（上限 2），ResizeObserver 自适应容器尺寸
 * - 离开视口暂停；关闭动效时只绘制一帧静态画面
 * - 记录指针位置（相对画布，CSS 像素），供交互特效使用
 */
export function useCanvas2D(draw: Draw2D, setup?: (size: { width: number; height: number }) => void) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [wrapRef, inView] = useInView<HTMLDivElement>({ once: false, threshold: 0 })
  const motion = useMotionEnabled()
  const drawRef = useRef(draw)
  const setupRef = useRef(setup)
  drawRef.current = draw
  setupRef.current = setup

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !wrap || !ctx) return

    const pointer = { x: -9999, y: -9999, active: false }
    let width = 0
    let height = 0
    let frame = 0
    let last = performance.now()
    const start = last

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = wrap.clientWidth
      height = wrap.clientHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      setupRef.current?.({ width, height })
      if (!motion || !inView) render(performance.now())
    }

    const render = (now: number) => {
      const delta = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, width, height)
      drawRef.current({ ctx, width, height, time: (now - start) / 1000, delta, pointer })
    }

    const loop = (now: number) => {
      render(now)
      frame = requestAnimationFrame(loop)
    }

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active = true
    }
    const onLeave = () => {
      pointer.active = false
      pointer.x = -9999
      pointer.y = -9999
    }

    const observer = new ResizeObserver(resize)
    observer.observe(wrap)
    resize()
    wrap.addEventListener('pointermove', onMove)
    wrap.addEventListener('pointerleave', onLeave)
    if (motion && inView) frame = requestAnimationFrame(loop)
    else render(performance.now())

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      wrap.removeEventListener('pointermove', onMove)
      wrap.removeEventListener('pointerleave', onLeave)
    }
  }, [motion, inView, wrapRef])

  return { canvasRef, wrapRef }
}
