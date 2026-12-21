'use client'

import { useRef } from 'react'

import { cn } from '@/lib/utils'

import { useCanvas2D } from './use-canvas-2d'
import { useThemeColors } from './use-theme-colors'

type Node = { x: number; y: number; vx: number; vy: number }

/**
 * 星座连线（Canvas 2D）：节点缓慢漂移，距离小于阈值时连线，指针附近的节点被轻微吸引。
 * 节点数量按面积自适应（约每 4500px² 一个，24–110 个），小屏自动减少计算量。
 */
export function ConstellationCanvas({ label, className }: { label: string; className?: string }) {
  const colors = useThemeColors()
  const nodes = useRef<Node[]>([])

  const { canvasRef, wrapRef } = useCanvas2D(
    ({ ctx, width, height, delta, pointer }) => {
      const link = Math.min(140, width / 5)
      for (const node of nodes.current) {
        if (pointer.active) {
          const dx = pointer.x - node.x
          const dy = pointer.y - node.y
          const dist = Math.hypot(dx, dy)
          if (dist < 160 && dist > 1) {
            node.vx += (dx / dist) * 6 * delta
            node.vy += (dy / dist) * 6 * delta
          }
        }
        node.vx *= 0.99
        node.vy *= 0.99
        node.x += node.vx * delta * 20
        node.y += node.vy * delta * 20
        if (node.x < 0 || node.x > width) node.vx *= -1
        if (node.y < 0 || node.y > height) node.vy *= -1
      }
      const list = nodes.current
      ctx.lineWidth = 1
      for (let i = 0; i < list.length; i++) {
        const a = list[i]!
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j]!
          const dist = Math.hypot(a.x - b.x, a.y - b.y)
          if (dist > link) continue
          ctx.globalAlpha = (1 - dist / link) * 0.5
          ctx.strokeStyle = colors.primary
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = colors.primary
      for (const node of list) {
        ctx.beginPath()
        ctx.arc(node.x, node.y, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    ({ width, height }) => {
      const count = Math.min(110, Math.max(24, Math.round((width * height) / 4500)))
      nodes.current = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
      }))
    },
  )

  return (
    <div ref={wrapRef} className={cn('effect-canvas', className)} role="img" aria-label={label}>
      <canvas ref={canvasRef} className="effect-canvas__2d" aria-hidden="true" />
    </div>
  )
}

/** 流动波纹线（Canvas 2D）：多条相位错开的正弦曲线，适合作为页头 / 登录页背景 */
export function WaveLines({ label, className, lines = 6 }: { label: string; className?: string; lines?: number }) {
  const colors = useThemeColors()
  const { canvasRef, wrapRef } = useCanvas2D(({ ctx, width, height, time }) => {
    const palette = [colors.chart1, colors.chart2, colors.chart3]
    for (let line = 0; line < lines; line++) {
      const amplitude = height * (0.08 + line * 0.025)
      const frequency = 0.006 + line * 0.0012
      const phase = time * (0.6 + line * 0.12) + line
      ctx.beginPath()
      for (let x = 0; x <= width; x += 6) {
        const y = height / 2 + Math.sin(x * frequency + phase) * amplitude * Math.sin(time * 0.3 + line)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = palette[line % palette.length] ?? colors.primary
      ctx.globalAlpha = 0.25 + (line / lines) * 0.5
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  })

  return (
    <div ref={wrapRef} className={cn('effect-canvas', className)} role="img" aria-label={label}>
      <canvas ref={canvasRef} className="effect-canvas__2d" aria-hidden="true" />
    </div>
  )
}
