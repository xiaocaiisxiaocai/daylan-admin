import { describe, expect, it } from 'vitest'

import { activeConditions, applyQuery, isConditionComplete, type Condition, type Query, type QueryField } from '@/lib/table/query'

type Row = { name: string; age: number; tag: string; at: string | null }

const rows: Row[] = [
  { name: 'Alice', age: 30, tag: 'a', at: '2026-03-10T08:00:00+08:00' },
  { name: 'Bob', age: 25, tag: 'b', at: '2026-03-10T23:30:00+08:00' },
  { name: 'alina', age: 41, tag: 'a', at: null },
]

const fields: QueryField<Row>[] = [
  { id: 'name', label: 'name', type: 'text', getValue: (r) => r.name },
  { id: 'age', label: 'age', type: 'number', getValue: (r) => r.age },
  { id: 'tag', label: 'tag', type: 'enum', getValue: (r) => r.tag },
  { id: 'at', label: 'at', type: 'date', getValue: (r) => r.at },
]

let n = 0
const cond = (c: Omit<Condition, 'id'>): Condition => ({ id: `c${n++}`, ...c })
const and = (...conditions: Condition[]): Query => ({ combinator: 'and', conditions })
const or = (...conditions: Condition[]): Query => ({ combinator: 'or', conditions })
const names = (query: Query, options = {}) => applyQuery(rows, query, fields, options).map((r) => r.name)

describe('applyQuery / 文本', () => {
  it('contains 忽略大小写', () => {
    expect(names(and(cond({ field: 'name', operator: 'contains', value: 'AL' })))).toEqual(['Alice', 'alina'])
  })
  it('notContains / eq / startsWith / endsWith', () => {
    expect(names(and(cond({ field: 'name', operator: 'notContains', value: 'al' })))).toEqual(['Bob'])
    expect(names(and(cond({ field: 'name', operator: 'eq', value: 'bob' })))).toEqual(['Bob'])
    expect(names(and(cond({ field: 'name', operator: 'startsWith', value: 'ali' })))).toEqual(['Alice', 'alina'])
    expect(names(and(cond({ field: 'name', operator: 'endsWith', value: 'ce' })))).toEqual(['Alice'])
  })
})

describe('applyQuery / 数字', () => {
  it('比较运算符', () => {
    expect(names(and(cond({ field: 'age', operator: 'gt', value: '30' })))).toEqual(['alina'])
    expect(names(and(cond({ field: 'age', operator: 'gte', value: '30' })))).toEqual(['Alice', 'alina'])
    expect(names(and(cond({ field: 'age', operator: 'lt', value: '30' })))).toEqual(['Bob'])
  })
  it('between 边界包含，且上下界写反也能工作', () => {
    expect(names(and(cond({ field: 'age', operator: 'between', value: '25', value2: '30' })))).toEqual(['Alice', 'Bob'])
    expect(names(and(cond({ field: 'age', operator: 'between', value: '30', value2: '25' })))).toEqual(['Alice', 'Bob'])
  })
})

describe('applyQuery / 枚举', () => {
  it('in / notIn', () => {
    expect(names(and(cond({ field: 'tag', operator: 'in', value: ['b'] })))).toEqual(['Bob'])
    expect(names(and(cond({ field: 'tag', operator: 'notIn', value: ['b'] })))).toEqual(['Alice', 'alina'])
  })
})

describe('applyQuery / 日期与时区', () => {
  it('不传时区时使用运行环境本地日历日（测试环境固定为 Asia/Shanghai）', () => {
    expect(names(and(cond({ field: 'at', operator: 'on', value: '2026-03-10' })))).toEqual(['Alice', 'Bob'])
  })
  it('服务端传入 tz=-480 时，UTC 次日 15:30 的数据仍属于用户本地的 3 月 10 日', () => {
    // Bob: 2026-03-10 23:30 +08:00 = 2026-03-10 15:30 UTC；换成 UTC+14 才会跨日，这里验证偏移确实参与计算
    expect(names(and(cond({ field: 'at', operator: 'on', value: '2026-03-10' })), { tzOffsetMinutes: -480 })).toEqual(['Alice', 'Bob'])
    expect(names(and(cond({ field: 'at', operator: 'on', value: '2026-03-11' })), { tzOffsetMinutes: -840 })).toEqual(['Bob'])
  })
  it('before / after / between，空日期不命中', () => {
    expect(names(and(cond({ field: 'at', operator: 'after', value: '2026-03-09' })))).toEqual(['Alice', 'Bob'])
    expect(names(and(cond({ field: 'at', operator: 'before', value: '2026-03-11' })))).toEqual(['Alice', 'Bob'])
    expect(names(and(cond({ field: 'at', operator: 'between', value: '2026-03-10', value2: '2026-03-10' })))).toEqual(['Alice', 'Bob'])
  })
})

describe('applyQuery / 空值与组合', () => {
  it('empty / notEmpty', () => {
    expect(names(and(cond({ field: 'at', operator: 'empty' })))).toEqual(['alina'])
    expect(names(and(cond({ field: 'at', operator: 'notEmpty' })))).toEqual(['Alice', 'Bob'])
  })
  it('and 取交集，or 取并集', () => {
    const a = cond({ field: 'tag', operator: 'in', value: ['a'] })
    const b = cond({ field: 'age', operator: 'gt', value: '35' })
    expect(names(and(a, b))).toEqual(['alina'])
    expect(names(or(a, cond({ field: 'name', operator: 'eq', value: 'bob' })))).toEqual(['Alice', 'Bob', 'alina'])
  })
  it('未填完整的条件不参与筛选，也不会清空结果', () => {
    const incomplete = cond({ field: 'name', operator: 'contains', value: '' })
    expect(isConditionComplete(incomplete)).toBe(false)
    expect(activeConditions(and(incomplete))).toHaveLength(0)
    expect(names(and(incomplete))).toHaveLength(3)
    expect(isConditionComplete(cond({ field: 'age', operator: 'between', value: '1' }))).toBe(false)
  })
  it('未知字段的条件被忽略', () => {
    expect(names(and(cond({ field: 'nope', operator: 'eq', value: 'x' })))).toHaveLength(3)
  })
})
