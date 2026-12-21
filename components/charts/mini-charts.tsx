'use client'

import { format } from 'date-fns'
import { useMemo } from 'react'

import { useDateFnsLocale, useWeekStartsOn } from '@/components/datetime/use-date-locale'
import { useI18n } from '@/components/providers/preferences-provider'
import { buildHeatmap, funnelStages, getTrend, sparklinePath } from '@/lib/charts/geometry'
import { formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'

const SPARK_W = 100
const SPARK_H = 28

/**
 * 迷你趋势图：嵌在表格行、指标卡里看走势，不画坐标轴。
 * 走势上升用成功色、下降用危险色（成本类指标可通过 invert 反转语义）；用 SVG 路径直接绘制，渲染几十个也很轻。
 */
export function Sparkline({
  values,
  label,
  invert = false,
  className,
}: {
  values: number[]
  /** 屏幕阅读器读到的说明，例如「近 7 天订单：上升」 */
  label: string
  invert?: boolean
  className?: string
}) {
  const trend = getTrend(values)
  const good = invert ? 'down' : 'up'
  const tone = trend === 'flat' ? 'flat' : trend === good ? 'good' : 'bad'
  const path = sparklinePath(values, SPARK_W, SPARK_H)

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
      className={cn('sparkline', className)}
      data-tone={tone}
      preserveAspectRatio="none"
    >
      {path ? <path d={path} fill="none" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /> : null}
    </svg>
  )
}

/**
 * 漏斗图：逐级转化。每一行显示该阶段数值、占首阶段的宽度，以及相对上一阶段的转化率。
 * 用条形而不是梯形：数值比较更准确，窄屏也不会变形。
 */
export function FunnelChart({
  stages,
  conversionLabel,
}: {
  stages: { label: string; value: number }[]
  conversionLabel: string
}) {
  const { locale } = useI18n()
  const computed = funnelStages(stages.map((stage) => stage.value))

  return (
    <ol className="funnel">
      {stages.map((stage, index) => {
        const { widthRatio, conversion } = computed[index] ?? { widthRatio: 0, conversion: null }
        return (
          <li key={stage.label} className="funnel__row">
            <span className="funnel__label" title={stage.label}>
              {stage.label}
            </span>
            <div className="funnel__track">
              <div className="funnel__bar" style={{ width: `${Math.max(widthRatio * 100, 2)}%`, opacity: 1 - index * 0.14 }} />
            </div>
            <span className="funnel__value tabular">{new Intl.NumberFormat(locale).format(stage.value)}</span>
            <span className="funnel__rate tabular" aria-label={conversion === null ? undefined : `${conversionLabel} ${formatPercent(conversion, locale, 1)}`}>
              {conversion === null ? '' : formatPercent(conversion, locale, 1)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * 热力日历：按周分列的活跃度（提交、登录、打卡）。颜色分 5 档，格子悬停显示日期与数值。
 * 窄屏横向滚动；最近一周靠右并默认滚到最右侧，因为最新数据最重要。
 */
export function CalendarHeatmap({
  data,
  endDate,
  weeks = 26,
  summary,
  cellLabel,
  lessLabel,
  moreLabel,
}: {
  data: Record<string, number>
  endDate: Date
  weeks?: number
  summary: (values: { total: number; weeks: number }) => string
  cellLabel: (values: { date: string; count: number }) => string
  lessLabel: string
  moreLabel: string
}) {
  const { locale } = useI18n()
  const dateLocale = useDateFnsLocale()
  const weekStartsOn = useWeekStartsOn()
  const { columns, total } = useMemo(() => buildHeatmap(data, endDate, weeks, weekStartsOn), [data, endDate, weeks, weekStartsOn])

  const weekdayLabels = columns[0]?.map((cell) => new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(cell.date)) ?? []
  // 每个月第一次出现在列首时标注月份。相邻不足 3 列的标签会互相重叠，此时保留较新的月份
  const months: string[] = []
  let lastMonth = -1
  let lastShown = -1
  columns.forEach((column, index) => {
    const month = column[0]?.date.getMonth() ?? -1
    if (month === lastMonth) {
      months.push('')
      return
    }
    lastMonth = month
    if (lastShown >= 0 && index - lastShown < 3) months[lastShown] = ''
    months.push(new Intl.DateTimeFormat(locale, { month: 'short' }).format(column[0]?.date))
    lastShown = index
  })

  return (
    <figure className="heatmap">
      <div
        className="heatmap__scroll"
        ref={(element) => {
          if (element) element.scrollLeft = element.scrollWidth
        }}
      >
        <div className="heatmap__body" role="img" aria-label={summary({ total, weeks })}>
          <div className="heatmap__weekdays" aria-hidden="true">
            {weekdayLabels.map((name, index) => (
              <span key={`${name}-${index}`}>{index % 2 === 0 ? name : ''}</span>
            ))}
          </div>
          <div className="heatmap__grid" style={{ gridTemplateColumns: `repeat(${columns.length}, var(--heatmap-cell))` }}>
            {columns.map((column, index) => (
              <div key={column[0]?.key} className="heatmap__column">
                <span className="heatmap__month" aria-hidden="true">
                  {months[index]}
                </span>
                {column.map((cell) => (
                  <span
                    key={cell.key}
                    className="heatmap__cell"
                    data-level={cell.level}
                    data-future={cell.future || undefined}
                    title={cell.future ? undefined : cellLabel({ date: format(cell.date, 'PPP', { locale: dateLocale }), count: cell.value })}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="heatmap__legend" aria-hidden="true">
        <span>{lessLabel}</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <span key={level} className="heatmap__cell" data-level={level} />
        ))}
        <span>{moreLabel}</span>
      </figcaption>
    </figure>
  )
}
