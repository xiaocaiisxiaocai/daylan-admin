'use client'

import { ringProgress } from '@/lib/charts/geometry'
import { cn } from '@/lib/utils'

/**
 * 环形进度：中心可放百分比或自定义内容（存储用量、任务完成度）。
 * 进度变化有过渡动画；role="progressbar" 让读屏器读到数值。
 */
export function ProgressRing({
  value,
  size = 96,
  stroke = 8,
  label,
  tone = 'primary',
  children,
  className,
}: {
  value: number
  size?: number
  stroke?: number
  label: string
  tone?: 'primary' | 'success' | 'warning' | 'danger'
  children?: React.ReactNode
  className?: string
}) {
  const radius = (size - stroke) / 2
  const { circumference, dashOffset, percent } = ringProgress(radius, value)

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('progress-ring', className)}
      data-tone={tone}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="progress-ring__svg" aria-hidden="true">
        <circle className="progress-ring__track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} fill="none" />
        <circle
          className="progress-ring__bar"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="progress-ring__content">{children ?? <span className="progress-ring__value tabular">{Math.round(percent)}%</span>}</div>
    </div>
  )
}
