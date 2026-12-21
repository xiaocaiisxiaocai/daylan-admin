import { describe, expect, it } from 'vitest'

import { ringProgress } from '@/lib/charts/geometry'
import {
  PHONE_COUNTRIES,
  countChars,
  digitsOnly,
  formatAmount,
  formatPhone,
  isCompletePhone,
  parseAmount,
  truncateChars,
} from '@/lib/inputs/format'
import { getVisibleRange, placeTooltip } from '@/lib/ui/layout'

const [CN, US, GB, SG] = PHONE_COUNTRIES as [(typeof PHONE_COUNTRIES)[number], ...(typeof PHONE_COUNTRIES)[number][]]

describe('digitsOnly', () => {
  it('去掉非数字，全角数字归一为半角', () => {
    expect(digitsOnly('138-0013 8000')).toBe('13800138000')
    expect(digitsOnly('１３８００')).toBe('13800')
    expect(digitsOnly('abc')).toBe('')
  })
})

describe('formatPhone / isCompletePhone', () => {
  it('中国大陆 3-4-4 分组，逐位输入时不多补空格', () => {
    expect(formatPhone(CN, '1')).toBe('1')
    expect(formatPhone(CN, '1380')).toBe('138 0')
    expect(formatPhone(CN, '13800138000')).toBe('138 0013 8000')
    expect(formatPhone(CN, '138 0013 8000 9999')).toBe('138 0013 8000')
  })
  it('其他地区分组', () => {
    expect(formatPhone(US, '4155550132')).toBe('415 555 0132')
    expect(formatPhone(GB, '7911123456')).toBe('7911 123456')
    expect(formatPhone(SG, '81234567')).toBe('8123 4567')
  })
  it('校验：位数与首位规则', () => {
    expect(isCompletePhone(CN, '138 0013 8000')).toBe(true)
    expect(isCompletePhone(CN, '12800138000')).toBe(false)
    expect(isCompletePhone(CN, '1380013800')).toBe(false)
    expect(isCompletePhone(SG, '8123 4567')).toBe(true)
    expect(isCompletePhone(SG, '1123 4567')).toBe(false)
  })
})

describe('parseAmount', () => {
  it('千分位、货币符号、空格与全角字符', () => {
    expect(parseAmount('1,234.5')).toBe(1234.5)
    expect(parseAmount('¥ 1,234')).toBe(1234)
    expect(parseAmount('１２３４．５')).toBe(1234.5)
    expect(parseAmount('.5')).toBe(0.5)
    expect(parseAmount('5.')).toBe(5)
  })
  it('超出小数位四舍五入', () => {
    expect(parseAmount('1.004', { decimals: 2 })).toBe(1)
    expect(parseAmount('1.236', { decimals: 2 })).toBe(1.24)
    expect(parseAmount('1.5', { decimals: 0 })).toBe(2)
  })
  it('非法输入返回 null', () => {
    for (const bad of ['', 'abc', '1.2.3', '1e5', '.', '-5', '--1', '12a']) expect(parseAmount(bad)).toBeNull()
  })
  it('allowNegative 时接受负数', () => {
    expect(parseAmount('-12.5', { allowNegative: true })).toBe(-12.5)
    expect(parseAmount('-', { allowNegative: true })).toBeNull()
  })
})

describe('formatAmount', () => {
  it('按语言加千分位并固定小数位', () => {
    expect(formatAmount(1234.5, 'en-US')).toBe('1,234.50')
    expect(formatAmount(1234567, 'zh-CN', 0)).toBe('1,234,567')
  })
})

describe('countChars / truncateChars', () => {
  it('按用户看到的字符计数：emoji、组合字符算一个', () => {
    expect(countChars('你好')).toBe(2)
    expect(countChars('a😀b')).toBe(3)
    expect(countChars('👨‍👩‍👧')).toBe(1)
    expect(countChars('é')).toBe(1)
    expect(countChars('')).toBe(0)
  })
  it('截断不会把一个字符切成两半', () => {
    expect(truncateChars('abcdef', 3)).toBe('abc')
    expect(truncateChars('a😀b😀c', 3)).toBe('a😀b')
    expect(truncateChars('👨‍👩‍👧👨‍👩‍👧', 1)).toBe('👨‍👩‍👧')
    expect(truncateChars('短文本', 10)).toBe('短文本')
  })
})

describe('getVisibleRange', () => {
  const base = { viewportHeight: 200, itemHeight: 40, total: 1000, overscan: 2 }
  it('顶部：从 0 开始，包含前后缓冲', () => {
    expect(getVisibleRange({ ...base, scrollTop: 0 })).toEqual({ start: 0, end: 7 })
  })
  it('中间：可见区域前后各多渲染 overscan 行', () => {
    expect(getVisibleRange({ ...base, scrollTop: 4000 })).toEqual({ start: 98, end: 107 })
  })
  it('底部：不会超过总数', () => {
    expect(getVisibleRange({ ...base, scrollTop: 39_800 }).end).toBe(1000)
  })
  it('空列表、非法行高、负滚动值', () => {
    expect(getVisibleRange({ ...base, scrollTop: 0, total: 0 })).toEqual({ start: 0, end: 0 })
    expect(getVisibleRange({ ...base, scrollTop: 0, itemHeight: 0 })).toEqual({ start: 0, end: 0 })
    expect(getVisibleRange({ ...base, scrollTop: -50 }).start).toBe(0)
  })
  it('渲染行数远小于总数（这正是虚拟列表的意义）', () => {
    const { start, end } = getVisibleRange({ ...base, scrollTop: 12_000 })
    expect(end - start).toBeLessThan(15)
  })
})

describe('placeTooltip', () => {
  const viewport = { width: 1000, height: 700 }
  const size = { width: 300, height: 120 }

  it('空间足够时放在首选一侧并水平居中对齐目标', () => {
    const result = placeTooltip({ top: 100, left: 400, width: 100, height: 40 }, size, viewport, { preferred: 'bottom' })
    expect(result.side).toBe('bottom')
    expect(result.top).toBe(100 + 40 + 12)
    expect(result.left).toBe(450 - 150)
  })
  it('下方放不下时翻到上方', () => {
    const result = placeTooltip({ top: 600, left: 400, width: 100, height: 40 }, size, viewport, { preferred: 'bottom' })
    expect(result.side).toBe('top')
    expect(result.top).toBe(600 - 120 - 12)
  })
  it('目标靠近左右边缘时，气泡被限制在视口内', () => {
    const left = placeTooltip({ top: 100, left: 0, width: 40, height: 40 }, size, viewport)
    expect(left.left).toBeGreaterThanOrEqual(8)
    const right = placeTooltip({ top: 100, left: 960, width: 40, height: 40 }, size, viewport)
    expect(right.left + size.width).toBeLessThanOrEqual(viewport.width - 8)
  })
  it('右侧放置', () => {
    const result = placeTooltip({ top: 300, left: 100, width: 80, height: 40 }, size, viewport, { preferred: 'right' })
    expect(result.side).toBe('right')
    expect(result.left).toBe(100 + 80 + 12)
  })
  it('气泡比视口还大时不会产生负坐标', () => {
    const result = placeTooltip({ top: 10, left: 10, width: 10, height: 10 }, { width: 2000, height: 2000 }, viewport)
    expect(result.top).toBeGreaterThanOrEqual(8)
    expect(result.left).toBeGreaterThanOrEqual(8)
  })
})

describe('ringProgress', () => {
  it('0% 全空、100% 全满、50% 一半', () => {
    const r = 40
    const c = 2 * Math.PI * r
    expect(ringProgress(r, 0).dashOffset).toBeCloseTo(c)
    expect(ringProgress(r, 100).dashOffset).toBeCloseTo(0)
    expect(ringProgress(r, 50).dashOffset).toBeCloseTo(c / 2)
  })
  it('越界与非法值被限制', () => {
    expect(ringProgress(10, 150).percent).toBe(100)
    expect(ringProgress(10, -5).percent).toBe(0)
    expect(ringProgress(10, Number.NaN).percent).toBe(0)
  })
})
