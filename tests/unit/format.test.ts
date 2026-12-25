import { describe, expect, it } from 'vitest'

import { formatDate } from '@/lib/format'
import { animationProgress } from '@/lib/ui/animation'

describe('formatDate', () => {
  // 上海 11 月 20 日 07:00 = UTC 11 月 19 日 23:00（测试环境固定为 Asia/Shanghai）
  const instant = '2026-11-19T23:00:00Z'
  it('默认使用运行环境的本地时区', () => {
    expect(formatDate(instant, 'zh-CN')).toBe('2026/11/20')
  })
  it('指定时区后结果与运行环境无关，供服务端首帧使用', () => {
    expect(formatDate(instant, 'zh-CN', false, 'UTC')).toBe('2026/11/19')
    expect(formatDate(instant, 'zh-CN', true, 'UTC')).toBe('2026/11/19 23:00')
  })
})

describe('animationProgress', () => {
  it('首帧时间早于启动时间时为 0，不会出现负值', () => {
    expect(animationProgress(984, 1000, 900)).toBe(0)
  })
  it('正常推进，结束后停在 1；时长为 0 时直接完成', () => {
    expect(animationProgress(1450, 1000, 900)).toBe(0.5)
    expect(animationProgress(5000, 1000, 900)).toBe(1)
    expect(animationProgress(1000, 1000, 0)).toBe(1)
  })
})
