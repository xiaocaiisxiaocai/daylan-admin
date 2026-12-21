'use client'

import { Label, Pie, PieChart, PolarAngleAxis, PolarGrid, RadialBar, RadialBarChart, Radar, RadarChart } from 'recharts'

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { gaugeTone, type GaugeTone } from '@/lib/charts/geometry'
import { cn } from '@/lib/utils'

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-3)']

export type Slice = { key: string; label: string; value: number }

/**
 * 环形图：看构成占比。中心显示合计；分类不超过 5–6 个，更多请合并为「其他」。
 */
export function DonutChart({
  data,
  totalLabel,
  format = (value) => String(value),
  className,
}: {
  data: Slice[]
  totalLabel: string
  format?: (value: number) => string
  className?: string
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const config: ChartConfig = Object.fromEntries(data.map((item, index) => [item.key, { label: item.label, color: COLORS[index % COLORS.length] }]))
  const rows = data.map((item) => ({ ...item, fill: `var(--color-${item.key})` }))

  return (
    <ChartContainer config={config} className={cn('chart chart--square', className)}>
      <PieChart accessibilityLayer>
        <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel nameKey="key" />} />
        <Pie data={rows} dataKey="value" nameKey="key" innerRadius="62%" strokeWidth={3} paddingAngle={1}>
          <Label
            content={({ viewBox }) =>
              viewBox && 'cx' in viewBox && 'cy' in viewBox ? (
                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) - 6} className="fill-foreground text-2xl font-semibold">
                    {format(total)}
                  </tspan>
                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 16} className="fill-muted-foreground text-xs">
                    {totalLabel}
                  </tspan>
                </text>
              ) : null
            }
          />
        </Pie>
        <ChartLegend itemSorter={null} content={<ChartLegendContent nameKey="key" />} />
      </PieChart>
    </ChartContainer>
  )
}

export type RadarSeries = { key: string; label: string }

/** 雷达图：多维度能力对比。维度 5–8 个为宜，各维度需使用同一量纲（如 0–100 分） */
export function RadarSeriesChart({
  data,
  angleKey,
  series,
  className,
}: {
  data: Record<string, string | number>[]
  angleKey: string
  series: RadarSeries[]
  className?: string
}) {
  const config: ChartConfig = Object.fromEntries(series.map((item, index) => [item.key, { label: item.label, color: COLORS[index % COLORS.length] }]))
  return (
    <ChartContainer config={config} className={cn('chart chart--square', className)}>
      <RadarChart accessibilityLayer data={data}>
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
        <PolarGrid />
        <PolarAngleAxis dataKey={angleKey} />
        {series.map((item) => (
          <Radar
            key={item.key}
            dataKey={item.key}
            stroke={`var(--color-${item.key})`}
            fill={`var(--color-${item.key})`}
            fillOpacity={0.25}
            strokeWidth={2}
          />
        ))}
        {series.length > 1 ? <ChartLegend itemSorter={null} content={<ChartLegendContent />} /> : null}
      </RadarChart>
    </ChartContainer>
  )
}

const TONE_COLOR: Record<GaugeTone, string> = {
  success: 'var(--success)',
  warning: 'var(--warning)',
  danger: 'var(--destructive)',
}

/**
 * 仪表盘（半圆）：单个 0–100 的使用率 / 完成度。
 * 默认按「越低越好」着色（CPU、内存、磁盘）；完成度类指标传 tone 覆盖。
 */
export function GaugeChart({
  value,
  label,
  tone,
  className,
}: {
  value: number
  label: string
  tone?: GaugeTone
  className?: string
}) {
  const clamped = Math.min(100, Math.max(0, value))
  const color = TONE_COLOR[tone ?? gaugeTone(clamped)]
  const config: ChartConfig = { value: { label, color } }

  return (
    <figure className={cn('gauge', className)}>
      <ChartContainer config={config} className="gauge__chart">
        <RadialBarChart data={[{ value: clamped }]} startAngle={180} endAngle={0} innerRadius="72%" outerRadius="100%" cy="82%">
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="value" background={{ fill: 'var(--muted)' }} cornerRadius={8} fill="var(--color-value)" />
        </RadialBarChart>
      </ChartContainer>
      <figcaption className="gauge__caption">
        <span className="gauge__value tabular" role="meter" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
          {Math.round(clamped)}%
        </span>
        <span className="gauge__label">{label}</span>
      </figcaption>
    </figure>
  )
}
