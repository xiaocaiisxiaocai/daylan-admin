import { describe, expect, it } from 'vitest'

import { buildCron, nextRuns, parseCron, readPreset, type CronSchedule } from '@/lib/cron/cron'

const schedule = (expression: string): CronSchedule => {
  const result = parseCron(expression)
  if (!result.ok) throw new Error(`invalid: ${expression}`)
  return result.schedule
}
const pad = (n: number) => String(n).padStart(2, '0')
const local = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
const runs = (expression: string, from: string, count = 3) => nextRuns(schedule(expression), new Date(from), count).map(local)

describe('parseCron', () => {
  it('支持列表、区间、步长、英文缩写，周日的 0 与 7 等价', () => {
    expect([...schedule('0,30 9-11 * * *').hour]).toEqual([9, 10, 11])
    expect([...schedule('5/20 * * * *').minute]).toEqual([5, 25, 45])
    expect([...schedule('0 0 * JAN,dec MON-FRI').month]).toEqual([1, 12])
    expect([...schedule('0 0 * * 7').dayOfWeek]).toEqual([0])
    expect(schedule('0 0 * * *').dayOfWeek.size).toBe(7)
    expect([...schedule('0 0 * * 5-7').dayOfWeek]).toEqual([5, 6, 0])
  })

  it.each([
    ['* * * *', { code: 'fieldCount' }],
    ['0 0 1 1 * 2030', { code: 'fieldCount' }],
    ['60 * * * *', { field: 'minute', code: 'range' }],
    ['0 9-5 * * *', { field: 'hour', code: 'range' }],
    ['*/0 * * * *', { field: 'minute', code: 'step' }],
    ['0 0 L * *', { field: 'dayOfMonth', code: 'syntax' }],
    ['0 0 1- * *', { field: 'dayOfMonth', code: 'syntax' }],
    ['0 0 * * 1,', { field: 'dayOfWeek', code: 'syntax' }],
    ['1.5 * * * *', { field: 'minute', code: 'syntax' }],
  ])('拒绝非法表达式 %s', (expression, error) => {
    expect(parseCron(expression)).toEqual({ ok: false, error })
  })
})

describe('nextRuns', () => {
  it('不包含起点本身，跨天继续', () => {
    expect(runs('0 9,18 * * *', '2026-03-01T09:00:00', 3)).toEqual(['2026-03-01 18:00', '2026-03-02 09:00', '2026-03-02 18:00'])
  })
  it('日与周同时受限时任一满足即触发', () => {
    // 2026-06-01 是周一
    expect(runs('0 0 3 * MON', '2026-06-01T12:00:00', 3)).toEqual(['2026-06-03 00:00', '2026-06-08 00:00', '2026-06-15 00:00'])
  })
  it('短月跳过 31 日，闰日能找到，永不触发返回空', () => {
    expect(runs('0 0 31 * *', '2026-01-31T00:00:00', 2)).toEqual(['2026-03-31 00:00', '2026-05-31 00:00'])
    expect(runs('0 0 29 2 *', '2026-01-01T00:00:00', 1)).toEqual(['2028-02-29 00:00'])
    expect(runs('0 0 30 2 *', '2026-01-01T00:00:00', 1)).toEqual([])
  })
})

describe('可视化配置互转', () => {
  it.each(['* * * * *', '*/15 * * * *', '30 * * * *', '5 9 * * *', '0 9 * * 1,3,5', '0 2 15 * *'])('%s 往返不变', (expression) => {
    const preset = readPreset(expression)
    expect(preset).not.toBeNull()
    expect(preset && buildCron(preset)).toBe(expression)
  })
  it('区间写法的星期会被识别，但复杂表达式只能按文本编辑', () => {
    expect(readPreset('0 9 * * MON-FRI')).toEqual({ mode: 'weekly', days: [1, 2, 3, 4, 5], hour: 9, minute: 0 })
    for (const expression of ['*/7 * * * *', '0 9-18 * * *', '0 0 1 1 *', '0 0 1 * 1', 'oops']) expect(readPreset(expression)).toBeNull()
  })
})
