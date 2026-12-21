import { describe, expect, it } from 'vitest'

import {
  parseCsv,
  parsePositiveInt,
  parseQuery,
  parseSort,
  parseTzOffset,
  serializeQuery,
  serializeSort,
} from '@/lib/table/list-params'
import type { Query } from '@/lib/table/query'

describe('parseSort / serializeSort', () => {
  const allowed = ['name', 'createdAt'] as const
  it('往返一致', () => {
    expect(parseSort('createdAt.desc', allowed)).toEqual({ id: 'createdAt', desc: true })
    expect(serializeSort({ id: 'name', desc: false })).toBe('name.asc')
    expect(serializeSort(null)).toBeNull()
  })
  it('非法字段、方向或格式一律忽略（白名单，防止按任意列排序）', () => {
    expect(parseSort('password.asc', allowed)).toBeNull()
    expect(parseSort('name.up', allowed)).toBeNull()
    expect(parseSort('name', allowed)).toBeNull()
    expect(parseSort('.asc', allowed)).toBeNull()
    expect(parseSort(null, allowed)).toBeNull()
  })
})

describe('parsePositiveInt', () => {
  it('合法值、回退与上限', () => {
    expect(parsePositiveInt('3', 1)).toBe(3)
    expect(parsePositiveInt('0', 1)).toBe(1)
    expect(parsePositiveInt('-2', 1)).toBe(1)
    expect(parsePositiveInt('1.5', 1)).toBe(1)
    expect(parsePositiveInt('abc', 10)).toBe(10)
    expect(parsePositiveInt(null, 10)).toBe(10)
    expect(parsePositiveInt('9999', 10, 100)).toBe(100)
  })
})

describe('parseCsv', () => {
  it('过滤非法值并去重', () => {
    expect(parseCsv('a,b,x,a', ['a', 'b', 'c'] as const)).toEqual(['a', 'b'])
    expect(parseCsv('', ['a'] as const)).toEqual([])
    expect(parseCsv(null, ['a'] as const)).toEqual([])
  })
})

describe('parseTzOffset', () => {
  it('只接受合理范围内的整数', () => {
    expect(parseTzOffset('-480')).toBe(-480)
    expect(parseTzOffset('0')).toBe(0)
    expect(parseTzOffset('9999')).toBeUndefined()
    expect(parseTzOffset('1.5')).toBeUndefined()
    expect(parseTzOffset('')).toBeUndefined()
    expect(parseTzOffset(null)).toBeUndefined()
  })
})

describe('parseQuery / serializeQuery', () => {
  const query: Query = {
    combinator: 'or',
    conditions: [
      { id: 'c1', field: 'name', operator: 'contains', value: '林' },
      { id: 'c2', field: 'role', operator: 'in', value: ['admin'] },
      { id: 'c3', field: 'name', operator: 'contains', value: '' },
    ],
  }
  it('只序列化填写完整的条件，往返一致', () => {
    const raw = serializeQuery(query)
    expect(raw).not.toBeNull()
    const back = parseQuery(raw)
    expect(back.combinator).toBe('or')
    expect(back.conditions.map((c) => c.id)).toEqual(['c1', 'c2'])
  })
  it('没有有效条件时返回 null', () => {
    expect(serializeQuery({ combinator: 'and', conditions: [] })).toBeNull()
  })
  it('损坏、越界或恶意输入回退为空查询，不抛错', () => {
    expect(parseQuery('{not json').conditions).toEqual([])
    expect(parseQuery('{"combinator":"xor","conditions":[]}').conditions).toEqual([])
    expect(parseQuery('{"combinator":"and","conditions":[{"id":"1","field":"a","operator":"drop table"}]}').conditions).toEqual([])
    const tooMany = JSON.stringify({
      combinator: 'and',
      conditions: Array.from({ length: 21 }, (_, i) => ({ id: String(i), field: 'name', operator: 'eq', value: 'x' })),
    })
    expect(parseQuery(tooMany).conditions).toEqual([])
    const tooLong = JSON.stringify({
      combinator: 'and',
      conditions: [{ id: '1', field: 'name', operator: 'eq', value: 'x'.repeat(201) }],
    })
    expect(parseQuery(tooLong).conditions).toEqual([])
  })
})
