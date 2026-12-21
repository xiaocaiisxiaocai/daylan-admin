import { ArrowDownRightIcon, ArrowRightIcon, ArrowUpRightIcon, type LucideIcon } from 'lucide-react'

import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export type Trend = 'up' | 'down' | 'flat'

type StatCardProps = {
  label: string
  value: React.ReactNode
  icon?: LucideIcon
  /** 已格式化的变化量，例如 "+12.4%" */
  delta?: string
  trend?: Trend
  hint?: string
  loading?: boolean
}

const trendIcon: Record<Trend, LucideIcon> = {
  up: ArrowUpRightIcon,
  down: ArrowDownRightIcon,
  flat: ArrowRightIcon,
}

export function StatCard({ label, value, icon: Icon, delta, trend = 'flat', hint, loading }: StatCardProps) {
  const TrendIcon = trendIcon[trend]
  return (
    <Card size="sm" className="motion-lift">
      <CardHeader>
        <p className="stat-card__label">
          {Icon ? <Icon aria-hidden="true" /> : null}
          {label}
        </p>
      </CardHeader>
      <CardContent className="stat-card__body">
        {loading ? <Skeleton className="stat-card__skeleton" /> : <p className="stat-card__value">{value}</p>}
        {delta || hint ? (
          <p className="stat-card__footer">
            {delta ? (
              <span className="stat-card__delta" data-trend={trend}>
                <TrendIcon aria-hidden="true" />
                {delta}
              </span>
            ) : null}
            {hint ? <span>{hint}</span> : null}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="stat-grid motion-stagger">{children}</div>
}
