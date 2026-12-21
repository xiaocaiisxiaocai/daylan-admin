'use client'

import { Bar, BarChart, XAxis, YAxis } from 'recharts'

import { useI18n } from '@/components/providers/preferences-provider'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { channelShare } from '@/lib/dashboard/data'
import { formatPercent } from '@/lib/format'

export function ChannelChart() {
  const { t, locale } = useI18n()
  const total = channelShare.reduce((sum, item) => sum + item.value, 0)

  const config = {
    value: { label: t('dashboard.ordersSeries'), color: 'var(--chart-1)' },
  } satisfies ChartConfig

  const data = channelShare.map((item) => ({ ...item, label: t(`dashboard.channels.${item.channel}`) }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.channelTitle')}</CardTitle>
        <CardDescription>{t('dashboard.channelDesc')}</CardDescription>
      </CardHeader>
      <CardContent className="dashboard__channel">
        <ChartContainer config={config} className="dashboard__channel-chart">
          <BarChart data={data} layout="vertical" margin={{ left: 0, right: 8 }}>
            <XAxis type="number" hide />
            <YAxis dataKey="label" type="category" tickLine={false} axisLine={false} width={72} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel={false} />} />
            <Bar dataKey="value" fill="var(--color-value)" radius={4} barSize={18} />
          </BarChart>
        </ChartContainer>
        <ul className="dashboard__channel-list">
          {data.map((item) => (
            <li key={item.channel} className="dashboard__channel-row">
              <span>{item.label}</span>
              <span className="dashboard__channel-share">{formatPercent(item.value / total, locale)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
