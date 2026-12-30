'use client'

import { useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'

import { useI18n } from '@/components/providers/preferences-provider'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DASHBOARD_RANGES, getTrendSeries, type DashboardRange } from '@/lib/dashboard/data'
import { formatNumber } from '@/lib/format'

export function RevenueChart({ range, onRangeChange }: { range: DashboardRange; onRangeChange: (range: DashboardRange) => void }) {
  const { t, locale } = useI18n()
  const data = useMemo(() => getTrendSeries(range), [range])

  const config = {
    revenue: { label: t('dashboard.revenueSeries'), color: 'var(--chart-1)' },
    orders: { label: t('dashboard.ordersSeries'), color: 'var(--chart-2)' },
  } satisfies ChartConfig

  // 数据是日历日（yyyy-mm-dd），会按 UTC 零点解析；显示也用 UTC，否则西半球用户看到的是前一天
  const formatTick = (value: string) =>
    new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'numeric', day: 'numeric' }).format(new Date(value))

  return (
    <Card className="dashboard__trend">
      <CardHeader>
        <CardTitle>{t('dashboard.trendTitle')}</CardTitle>
        <CardDescription>{t('dashboard.trendDesc')}</CardDescription>
        <CardAction>
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[range]}
            onValueChange={(next) => next[0] && onRangeChange(next[0] as DashboardRange)}
            aria-label={t('dashboard.trendTitle')}
          >
            {DASHBOARD_RANGES.map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {t(`dashboard.range.${value}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="dashboard__chart">
          <AreaChart data={data} margin={{ left: 4, right: 8, top: 8 }}>
            <defs>
              <linearGradient id="fill-revenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={28}
              tickFormatter={formatTick}
            />
            <YAxis
              yAxisId="revenue"
              tickLine={false}
              axisLine={false}
              width={48}
              tickFormatter={(value: number) => formatNumber(value, locale, { notation: 'compact' })}
            />
            <YAxis yAxisId="orders" orientation="right" hide />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" labelFormatter={(value) => formatTick(String(value))} />}
            />
            <Area
              yAxisId="revenue"
              dataKey="revenue"
              type="monotone"
              stroke="var(--color-revenue)"
              strokeWidth={2}
              fill="url(#fill-revenue)"
            />
            <Area
              yAxisId="orders"
              dataKey="orders"
              type="monotone"
              stroke="var(--color-orders)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              fill="transparent"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
