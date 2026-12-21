'use client'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

/**
 * 悬浮按钮组：帮助、反馈、回到顶部这类全局入口，固定在内容区右下角。
 * 在 fixed 定位下会避开刘海屏的安全区；absolute 用于在某个容器里局部使用（示例、预览）。
 * 纯图标按钮必须有 label，并通过 Tooltip 提示。
 */
export function FloatButtonGroup({
  children,
  position = 'fixed',
  className,
}: {
  children: React.ReactNode
  position?: 'fixed' | 'absolute'
  className?: string
}) {
  return (
    <div role="group" className={cn('float-group', `float-group--${position}`, className)}>
      {children}
    </div>
  )
}

export function FloatButton({
  label,
  icon,
  onClick,
  primary = false,
}: {
  label: string
  icon: React.ReactNode
  onClick?: () => void
  primary?: boolean
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant={primary ? 'default' : 'outline'} size="icon-lg" className="float-button" aria-label={label} onClick={onClick} />}
      >
        {icon}
      </TooltipTrigger>
      <TooltipContent side="left">{label}</TooltipContent>
    </Tooltip>
  )
}
