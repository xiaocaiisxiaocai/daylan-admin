import { describe, expect, it } from 'vitest'

import { buildHeatmap, funnelStages, gaugeTone, getTrend, heatmapLevel, sparklinePath } from '@/lib/charts/geometry'

describe('sparklinePath', () => {
  it('最大值贴顶、最小值贴底，边距内收', () => {
    const path = sparklinePath([0, 10], 100, 20, 2)
    expect(path).toBe('M2.00,18.00 L98.00,2.00')
  })
  it('空数据返回空路径；单点画在水平中央；平线画在垂直中线', () => {
    expect(sparklinePath([], 100, 20)).toBe('')
    expect(sparklinePath([5], 100, 20)).toBe('M50.00,10.00')
    expect(sparklinePath([3, 3, 3], 100, 20)).toBe('M2.00,10.00 L50.00,10.00 L98.00,10.00')
  })
  it('点数与输入一致', () => {
    expect(sparklinePath([1, 5, 2, 8, 4], 100, 24).split(' ')).toHaveLength(5)
  })
})

describe('getTrend', () => {
  it('以首尾判断走势', () => {
    expect(getTrend([1, 5, 9])).toBe('up')
    expect(getTrend([9, 5, 1])).toBe('down')
    expect(getTrend([3, 9, 3])).toBe('flat')
    expect(getTrend([4])).toBe('flat')
    expect(getTrend([])).toBe('flat')
  })
})

describe('funnelStages', () => {
  it('宽度相对第一阶段，转化率相对上一阶段', () => {
    const stages = funnelStages([1000, 600, 300, 150])
    expect(stages.map((s) => s.widthRatio)).toEqual([1, 0.6, 0.3, 0.15])
    expect(stages[0].conversion).toBeNull()
    expect(stages[1].conversion).toBeCloseTo(0.6)
    expect(stages[2].conversion).toBeCloseTo(0.5)
    expect(stages[3].conversion).toBeCloseTo(0.5)
  })
  it('第一阶段为 0 或上一阶段为 0 时不产生 NaN / Infinity', () => {
    for (const stage of funnelStages([0, 0, 5])) {
      expect(Number.isFinite(stage.widthRatio)).toBe(true)
      expect(stage.conversion === null || Number.isFinite(stage.conversion)).toBe(true)
    }
  })
  it('比第一阶段还大的值被限制在 100%', () => {
    expect(funnelStages([10, 50])[1].widthRatio).toBe(1)
  })
})

describe('heatmapLevel', () => {
  it('0 与负数为 0 档；有数据至少 1 档；最大值为最高档', () => {
    expect(heatmapLevel(0, 10)).toBe(0)
    expect(heatmapLevel(-3, 10)).toBe(0)
    expect(heatmapLevel(1, 100)).toBe(1)
    expect(heatmapLevel(100, 100)).toBe(4)
    expect(heatmapLevel(50, 100)).toBe(2)
    expect(heatmapLevel(5, 0)).toBe(0)
  })
})

describe('buildHeatmap', () => {
  // 2026-03-15 是周日；周一起点时它位于所在周的最后一格
  const end = new Date(2026, 2, 15)

  it('weeks 列 × 7 行；最后一列是 endDate 所在周', () => {
    const { columns } = buildHeatmap({}, end, 4, 1)
    expect(columns).toHaveLength(4)
    expect(columns.every((column) => column.length === 7)).toBe(true)
    expect(columns[3][6].key).toBe('2026-03-15')
    expect(columns[3][0].key).toBe('2026-03-09')
  })
  it('endDate 不是周末时，之后的格子标为 future 且不着色', () => {
    const wednesday = new Date(2026, 2, 11)
    const { columns } = buildHeatmap({ '2026-03-12': 9 }, wednesday, 2, 1)
    const last = columns[1]
    expect(last.filter((cell) => cell.future)).toHaveLength(4)
    expect(last.find((cell) => cell.key === '2026-03-12')?.level).toBe(0)
  })
  it('统计最大值与总和，只计入 endDate 及之前', () => {
    const { max, total } = buildHeatmap({ '2026-03-10': 3, '2026-03-14': 7, '2026-03-20': 99 }, end, 4, 1)
    expect(max).toBe(7)
    expect(total).toBe(10)
  })
  it('分档：最大值得最高档，无数据为 0 档', () => {
    const { columns } = buildHeatmap({ '2026-03-14': 8, '2026-03-13': 1 }, end, 2, 1)
    const byKey = new Map(columns.flat().map((cell) => [cell.key, cell]))
    expect(byKey.get('2026-03-14')?.level).toBe(4)
    expect(byKey.get('2026-03-13')?.level).toBe(1)
    expect(byKey.get('2026-03-12')?.level).toBe(0)
  })
})

describe('gaugeTone', () => {
  it('越低越好：正常 / 警告 / 危险', () => {
    expect(gaugeTone(30)).toBe('success')
    expect(gaugeTone(60)).toBe('warning')
    expect(gaugeTone(84)).toBe('warning')
    expect(gaugeTone(85)).toBe('danger')
  })
  it('支持自定义阈值', () => {
    expect(gaugeTone(50, { warning: 40, danger: 50 })).toBe('danger')
  })
})
