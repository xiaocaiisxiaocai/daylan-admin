'use client'

import { ActivityIcon, DownloadIcon, PercentIcon, ShoppingCartIcon, WalletIcon } from 'lucide-react'
import { toast } from 'sonner'

import { AnimatedNumber } from '@/components/common/animated-number'
import { PageHeader } from '@/components/common/page-header'
import { StatCard, StatGrid, type Trend } from '@/components/common/stat-card'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { dashboardStats } from '@/lib/dashboard/data'
import { formatCurrency, formatNumber, formatPercent } from '@/lib/format'

import { ChannelChart } from './channel-chart'
import { RecentActivity } from './recent-activity'
import { RevenueChart } from './revenue-chart'
import { TaskList } from './task-list'

function toTrend(delta: number): Trend {
  if (delta > 0) return 'up'
  if (delta < 0) return 'down'
  return 'flat'
}

export function DashboardView() {
  const { t, locale } = useI18n()
  const formatDelta = (delta: number) => `${delta > 0 ? '+' : ''}${formatPercent(delta, locale)}`

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('dashboard.eyebrow')}
        title={t('dashboard.title')}
        description={t('dashboard.description')}
        actions={
          <Button variant="outline" onClick={() => toast.success(t('showcase.demo.toastSaved'))}>
            <DownloadIcon data-icon="inline-start" />
            {t('dashboard.exportReport')}
          </Button>
        }
      />

      <StatGrid>
        <StatCard
          label={t('dashboard.stats.revenue')}
          icon={WalletIcon}
          value={<AnimatedNumber value={dashboardStats.revenue.value} format={(n) => formatCurrency(n, locale)} />}
          delta={formatDelta(dashboardStats.revenue.delta)}
          trend={toTrend(dashboardStats.revenue.delta)}
          hint={t('dashboard.vsLast')}
        />
        <StatCard
          label={t('dashboard.stats.orders')}
          icon={ShoppingCartIcon}
          value={<AnimatedNumber value={dashboardStats.orders.value} format={(n) => formatNumber(Math.round(n), locale)} />}
          delta={formatDelta(dashboardStats.orders.delta)}
          trend={toTrend(dashboardStats.orders.delta)}
          hint={t('dashboard.vsLast')}
        />
        <StatCard
          label={t('dashboard.stats.activeUsers')}
          icon={ActivityIcon}
          value={<AnimatedNumber value={dashboardStats.activeUsers.value} format={(n) => formatNumber(Math.round(n), locale)} />}
          delta={formatDelta(dashboardStats.activeUsers.delta)}
          trend={toTrend(dashboardStats.activeUsers.delta)}
          hint={t('dashboard.vsLast')}
        />
        <StatCard
          label={t('dashboard.stats.conversion')}
          icon={PercentIcon}
          value={<AnimatedNumber value={dashboardStats.conversion.value} format={(n) => formatPercent(n, locale, 2)} />}
          delta={formatDelta(dashboardStats.conversion.delta)}
          trend={toTrend(dashboardStats.conversion.delta)}
          hint={t('dashboard.vsLast')}
        />
      </StatGrid>

      <div className="dashboard__grid motion-stagger">
        <RevenueChart />
        <ChannelChart />
      </div>

      <div className="dashboard__grid dashboard__grid--even motion-reveal">
        <RecentActivity />
        <TaskList />
      </div>
    </div>
  )
}
