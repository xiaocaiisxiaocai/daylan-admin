import { describe, expect, it } from 'vitest'

import { matchesAccept } from '@/lib/inputs/accept'

const file = (name: string, type: string) => ({ name, type })

describe('matchesAccept', () => {
  it('MIME 类型精确匹配，忽略大小写与空格', () => {
    expect(matchesAccept(file('a.png', 'image/png'), 'image/png, image/jpeg')).toBe(true)
    expect(matchesAccept(file('a.png', 'image/png'), 'IMAGE/PNG')).toBe(true)
    expect(matchesAccept(file('a.exe', 'application/x-msdownload'), 'image/png,application/pdf')).toBe(false)
  })
  it('通配类型与扩展名', () => {
    expect(matchesAccept(file('a.webp', 'image/webp'), 'image/*')).toBe(true)
    expect(matchesAccept(file('a.txt', 'text/plain'), 'image/*')).toBe(false)
    expect(matchesAccept(file('REPORT.XLSX', ''), '.csv,.xlsx')).toBe(true)
    expect(matchesAccept(file('xlsx', ''), '.xlsx')).toBe(false)
  })
  it('系统无法识别类型时，只写了 MIME 规则则拒绝；没有规则则放行', () => {
    expect(matchesAccept(file('unknown', ''), 'image/png')).toBe(false)
    expect(matchesAccept(file('unknown', ''), undefined)).toBe(true)
    expect(matchesAccept(file('unknown', ''), '')).toBe(true)
    expect(matchesAccept(file('unknown', ''), '*/*')).toBe(true)
  })
})
