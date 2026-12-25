'use client'

import { addDays, format, startOfDay } from 'date-fns'
import { useMemo, useState } from 'react'

import { ClientOnly } from '@/components/common/client-only'
import { GaugeChart, DonutChart, RadarSeriesChart } from '@/components/charts/round-charts'
import { AreaSeriesChart, BarSeriesChart, LineSeriesChart } from '@/components/charts/series-charts'
import { CalendarHeatmap, FunnelChart, Sparkline } from '@/components/charts/mini-charts'
import { useI18n } from '@/components/providers/preferences-provider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatNumber } from '@/lib/format'

import { DemoBlock, DemoGrid } from './demo-block'

const VISITS = [4200, 5100, 4800, 6200, 7100, 8300]
const ORDERS = [820, 910, 860, 1120, 1290, 1480]
const ONLINE = [48, 56, 52, 71, 82, 96]
const OFFLINE = [32, 30, 35, 38, 36, 41]
const MOBILE = [2400, 2900, 2700, 3600, 4200, 5000]
const DESKTOP = [1500, 1700, 1600, 2000, 2200, 2400]
const TABLET = [300, 500, 500, 600, 700, 900]

const SPARKS = {
  orders: [12, 15, 14, 18, 17, 22, 26],
  revenue: [30, 28, 33, 31, 38, 41, 47],
  refunds: [3, 4, 3, 5, 6, 6, 8],
  latency: [220, 210, 215, 190, 180, 176, 168],
} as const

/** 固定种子的伪随机：示例数据在服务端与浏览器一致，不会造成 hydration 不匹配 */
function seeded(seed: number) {
  let value = seed
  return () => {
    value = (value + 0x6d2b79f5) | 0
    let t = Math.imul(value ^ (value >>> 15), 1 | value)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function ChartsDemos() {
  const { t, locale } = useI18n()
  const [grouping, setGrouping] = useState<'grouped' | 'stacked'>('grouped')
  const [today] = useState(() => startOfDay(new Date()))

  const months = useMemo(
    () => Array.from({ length: 6 }, (_, i) => new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(2026, i, 1))),
    [locale],
  )
  const rows = (...columns: [string, readonly number[]][]) =>
    months.map((month, i) => ({ month, ...Object.fromEntries(columns.map(([key, values]) => [key, values[i] ?? 0])) }))

  const lineData = rows(['visits', VISITS], ['orders', ORDERS])
  const barData = rows(['online', ONLINE], ['offline', OFFLINE])
  const areaData = rows(['mobile', MOBILE], ['desktop', DESKTOP], ['tablet', TABLET])

  const channels = (['search', 'direct', 'social', 'referral', 'email'] as const).map((key, i) => ({
    key,
    label: t(`charts.channels.${key}`),
    value: [4200, 2800, 1900, 1100, 600][i] ?? 0,
  }))

  const dimensions = (['speed', 'quality', 'cost', 'service', 'reliability', 'delivery'] as const).map((key, i) => ({
    dimension: t(`charts.dimensions.${key}`),
    a: [86, 78, 62, 90, 74, 82][i] ?? 0,
    b: [70, 88, 80, 66, 85, 60][i] ?? 0,
  }))

  const heatmapData = useMemo(() => {
    const random = seeded(2026)
    const result: Record<string, number> = {}
    for (let i = 0; i < 182; i++) {
      const date = addDays(today, -i)
      const weekend = date.getDay() === 0 || date.getDay() === 6
      const active = random() > (weekend ? 0.7 : 0.25)
      result[format(date, 'yyyy-MM-dd')] = active ? Math.floor(random() * (weekend ? 5 : 12)) + 1 : 0
    }
    return result
  }, [today])

  const funnel = (['visit', 'browse', 'cart', 'order', 'pay'] as const).map((key, i) => ({
    label: t(`charts.funnel.${key}`),
    value: [12000, 7800, 3400, 1500, 1200][i] ?? 0,
  }))

  const trendName = (trend: 'up' | 'down' | 'flat') => t(`charts.spark.${trend}`)

  return (
    <div className="showcase-stack">
      <DemoGrid>
        <DemoBlock title="LineChart" layout="full" code="<LineSeriesChart data xKey series format />">
          <LineSeriesChart
            data={lineData}
            xKey="month"
            series={[
              { key: 'visits', label: t('charts.series.visits') },
              { key: 'orders', label: t('charts.series.orders') },
            ]}
            format={(value) => formatNumber(value, locale)}
          />
        </DemoBlock>

        <DemoBlock title="BarChart" layout="full" code="<BarSeriesChart stacked data xKey series />">
          <div className="chart-toolbar">
            <ToggleGroup
              variant="outline"
              size="sm"
              value={[grouping]}
              onValueChange={(value) => value[0] && setGrouping(value[0] as 'grouped' | 'stacked')}
              aria-label={t('charts.mode.label')}
            >
              <ToggleGroupItem value="grouped">{t('charts.mode.grouped')}</ToggleGroupItem>
              <ToggleGroupItem value="stacked">{t('charts.mode.stacked')}</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <BarSeriesChart
            data={barData}
            xKey="month"
            stacked={grouping === 'stacked'}
            series={[
              { key: 'online', label: t('charts.series.online') },
              { key: 'offline', label: t('charts.series.offline') },
            ]}
            format={(value) => `¥${value}k`}
          />
        </DemoBlock>

        <DemoBlock title="AreaChart" layout="full" code="<AreaSeriesChart stacked data xKey series />">
          <AreaSeriesChart
            data={areaData}
            xKey="month"
            stacked
            series={[
              { key: 'mobile', label: t('charts.series.mobile') },
              { key: 'desktop', label: t('charts.series.desktop') },
              { key: 'tablet', label: t('charts.series.tablet') },
            ]}
            format={(value) => formatNumber(value, locale)}
          />
        </DemoBlock>

        <DemoBlock title="DonutChart" layout="full" code="<DonutChart data totalLabel format />">
          <DonutChart data={channels} totalLabel={t('charts.total')} format={(value) => formatNumber(value, locale)} />
        </DemoBlock>

        <DemoBlock title="RadarChart" layout="full" code="<RadarSeriesChart data angleKey series />">
          <RadarSeriesChart
            data={dimensions}
            angleKey="dimension"
            series={[
              { key: 'a', label: t('charts.series.teamA') },
              { key: 'b', label: t('charts.series.teamB') },
            ]}
          />
        </DemoBlock>

        <DemoBlock title="GaugeChart" layout="center" code="<GaugeChart value={72} label />">
          <div className="gauge-row">
            <GaugeChart value={38} label={t('charts.gauge.cpu')} />
            <GaugeChart value={72} label={t('charts.gauge.memory')} />
            <GaugeChart value={91} label={t('charts.gauge.disk')} />
          </div>
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="CalendarHeatmap" layout="full" wide code="<CalendarHeatmap data endDate weeks={26} />">
        <ClientOnly className="h-[149px] w-full sm:h-[163px]">
          <CalendarHeatmap
            data={heatmapData}
            endDate={today}
            weeks={26}
            summary={({ total, weeks }) => t('charts.heatmap.summary', { weeks, total })}
            cellLabel={({ date, count }) => t('charts.heatmap.cell', { date, count })}
            lessLabel={t('charts.heatmap.less')}
            moreLabel={t('charts.heatmap.more')}
          />
        </ClientOnly>
      </DemoBlock>

      <DemoGrid>
        <DemoBlock title="FunnelChart" layout="full" code="<FunnelChart stages conversionLabel />">
          <FunnelChart stages={funnel} conversionLabel={t('charts.funnel.conversion')} />
        </DemoBlock>

        <DemoBlock title="Sparkline" layout="full" code="<Sparkline values label invert />">
          <ul className="sparkline-list">
            {(['orders', 'revenue', 'refunds', 'latency'] as const).map((key) => {
              const values = SPARKS[key]
              const trend = (values.at(-1) ?? 0) > (values[0] ?? 0) ? 'up' : (values.at(-1) ?? 0) < (values[0] ?? 0) ? 'down' : 'flat'
              const name = t(`charts.spark.${key}`)
              return (
                <li key={key} className="sparkline-row">
                  <span className="sparkline-row__name">{name}</span>
                  <Sparkline values={[...values]} label={`${name}：${trendName(trend)}`} invert={key === 'refunds' || key === 'latency'} />
                  <span className="sparkline-row__value tabular">{values.at(-1)}</span>
                </li>
              )
            })}
          </ul>
        </DemoBlock>
      </DemoGrid>
    </div>
  )
}
