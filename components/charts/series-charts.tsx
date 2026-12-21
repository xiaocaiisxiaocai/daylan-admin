'use client'

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { cn } from '@/lib/utils'

export type ChartSeries = { key: string; label: string; color?: string }
type Datum = Record<string, string | number>

type SeriesChartProps = {
  data: Datum[]
  /** 横轴字段 */
  xKey: string
  series: ChartSeries[]
  /** 数值格式化（纵轴刻度与提示框） */
  format?: (value: number) => string
  className?: string
}

const DEFAULT_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-3)']

function buildConfig(series: ChartSeries[]): ChartConfig {
  return Object.fromEntries(
    series.map((item, index) => [item.key, { label: item.label, color: item.color ?? DEFAULT_COLORS[index % DEFAULT_COLORS.length] }]),
  )
}

/** 三种序列图共用的坐标轴、网格、提示与图例，保证风格一致 */
function Axes({ xKey, format, multiple }: { xKey: string; format?: (value: number) => string; multiple: boolean }) {
  return (
    <>
      <CartesianGrid vertical={false} />
      <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={8} />
      <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={format ? (value: number) => format(value) : undefined} />
      <ChartTooltip
        content={
          <ChartTooltipContent
            indicator="dot"
            formatter={
              format
                ? (value, name, item) => (
                    <div className="chart-tooltip-row">
                      <span className="chart-tooltip-dot" style={{ background: item.color }} aria-hidden="true" />
                      <span className="chart-tooltip-name">{name}</span>
                      <span className="chart-tooltip-value tabular">{format(Number(value))}</span>
                    </div>
                  )
                : undefined
            }
          />
        }
      />
      {multiple ? <ChartLegend itemSorter={null} content={<ChartLegendContent />} /> : null}
    </>
  )
}

/** 折线图：多条趋势对比。曲线用 monotone，避免过冲出现并不存在的峰值 */
export function LineSeriesChart({ data, xKey, series, format, className }: SeriesChartProps) {
  return (
    <ChartContainer config={buildConfig(series)} className={cn('chart', className)}>
      <LineChart accessibilityLayer data={data} margin={{ left: 4, right: 12, top: 8 }}>
        <Axes xKey={xKey} format={format} multiple={series.length > 1} />
        {series.map((item) => (
          <Line key={item.key} dataKey={item.key} type="monotone" stroke={`var(--color-${item.key})`} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        ))}
      </LineChart>
    </ChartContainer>
  )
}

/** 柱状图：stacked 为堆叠（看构成），否则分组（看对比） */
export function BarSeriesChart({ data, xKey, series, format, stacked = false, className }: SeriesChartProps & { stacked?: boolean }) {
  return (
    <ChartContainer config={buildConfig(series)} className={cn('chart', className)}>
      <BarChart accessibilityLayer data={data} margin={{ left: 4, right: 12, top: 8 }}>
        <Axes xKey={xKey} format={format} multiple={series.length > 1} />
        {series.map((item, index) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            fill={`var(--color-${item.key})`}
            stackId={stacked ? 'stack' : undefined}
            // 堆叠时只给最上面一层圆角，否则中间会出现缝隙状的圆角
            radius={stacked ? (index === series.length - 1 ? [4, 4, 0, 0] : 0) : [4, 4, 0, 0]}
          />
        ))}
      </BarChart>
    </ChartContainer>
  )
}

/** 面积图：stacked 为堆叠面积（看总量与构成） */
export function AreaSeriesChart({ data, xKey, series, format, stacked = false, className }: SeriesChartProps & { stacked?: boolean }) {
  return (
    <ChartContainer config={buildConfig(series)} className={cn('chart', className)}>
      <AreaChart accessibilityLayer data={data} margin={{ left: 4, right: 12, top: 8 }}>
        <defs>
          {series.map((item) => (
            <linearGradient key={item.key} id={`fill-${item.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={`var(--color-${item.key})`} stopOpacity={0.5} />
              <stop offset="95%" stopColor={`var(--color-${item.key})`} stopOpacity={0.05} />
            </linearGradient>
          ))}
        </defs>
        <Axes xKey={xKey} format={format} multiple={series.length > 1} />
        {series.map((item) => (
          <Area
            key={item.key}
            dataKey={item.key}
            type="monotone"
            stroke={`var(--color-${item.key})`}
            strokeWidth={2}
            fill={`url(#fill-${item.key})`}
            stackId={stacked ? 'stack' : undefined}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  )
}
