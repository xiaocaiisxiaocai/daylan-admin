import { Badge } from '@/components/ui/badge'

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

/** 状态标识：圆点 + 文字，颜色不单独承载信息 */
export function StatusBadge({
  tone = 'neutral',
  pulse = false,
  children,
}: {
  tone?: StatusTone
  pulse?: boolean
  children: React.ReactNode
}) {
  return (
    <Badge variant="outline">
      <span className="status-dot" data-tone={tone} data-pulse={pulse} aria-hidden="true" />
      {children}
    </Badge>
  )
}
