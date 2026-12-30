import { describe, expect, it } from 'vitest'

import type { User } from '@/lib/users/schema'
import { parseUserListParams, queryUsers } from '@/lib/users/list'

const make = (i: number, patch: Partial<User> = {}): User => ({
  id: `u${String(i).padStart(3, '0')}`,
  name: `用户${i}`,
  email: `user${i}@example.com`,
  role: 'editor',
  status: 'active',
  department: 'product',
  createdAt: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),
  version: 1,
  lastActiveAt: null,
  ...patch,
})

const users: User[] = [
  make(1, { role: 'admin', name: '林知远', lastActiveAt: '2026-02-01T00:00:00.000Z' }),
  make(2, { role: 'viewer', status: 'suspended', name: '周雨桐' }),
  make(3, { status: 'invited', phone: '13800001111' }),
  make(4, { role: 'admin', status: 'invited', lastActiveAt: '2026-02-03T00:00:00.000Z' }),
  ...Array.from({ length: 21 }, (_, i) => make(i + 5)),
]

const params = (query: string) => parseUserListParams(new URLSearchParams(query))

describe('parseUserListParams', () => {
  it('默认值', () => {
    const p = params('')
    expect(p).toMatchObject({ page: 1, pageSize: 10, sort: { id: 'createdAt', desc: true }, q: '', role: [], status: [], all: false })
  })
  it('非法参数回退默认值，页大小有硬上限', () => {
    const p = params('page=-1&size=100000&sort=hack.asc&role=root,admin&status=nope')
    expect(p.page).toBe(1)
    expect(p.pageSize).toBe(100)
    expect(p.sort.id).toBe('createdAt')
    expect(p.role).toEqual(['admin'])
    expect(p.status).toEqual([])
  })
})

describe('queryUsers / 分页', () => {
  it('返回总数与当前页，默认按创建时间倒序', () => {
    const r = queryUsers(users, params('size=10'))
    expect(r.total).toBe(25)
    expect(r.items).toHaveLength(10)
    expect(r.items[0].id).toBe('u025')
  })
  it('翻页不重复、不遗漏', () => {
    const ids = [1, 2, 3].flatMap((page) => queryUsers(users, params(`page=${page}&size=10`)).items.map((u) => u.id))
    expect(ids).toHaveLength(25)
    expect(new Set(ids).size).toBe(25)
  })
  it('页码越界时回到最后一页', () => {
    const r = queryUsers(users, params('page=99&size=10'))
    expect(r.page).toBe(3)
    expect(r.items).toHaveLength(5)
  })
  it('筛选后无结果：总数为 0，items 为空，页码为 1', () => {
    const r = queryUsers(users, params('q=不存在的人'))
    expect(r).toMatchObject({ total: 0, items: [], page: 1 })
  })
  it('all=1 忽略分页并返回全部匹配行（导出）', () => {
    const r = queryUsers(users, params('all=1&size=10'))
    expect(r.items).toHaveLength(25)
  })
})

describe('queryUsers / 搜索与筛选', () => {
  it('q 匹配姓名、邮箱、手机号，忽略大小写', () => {
    expect(queryUsers(users, params('q=林知')).total).toBe(1)
    expect(queryUsers(users, params('q=USER3@')).total).toBe(1)
    expect(queryUsers(users, params('q=1380000')).total).toBe(1)
  })
  it('角色 / 状态分面：同维度取并集，不同维度取交集', () => {
    expect(queryUsers(users, params('role=admin')).total).toBe(2)
    expect(queryUsers(users, params('role=admin,viewer')).total).toBe(3)
    expect(queryUsers(users, params('role=admin&status=invited')).total).toBe(1)
  })
  it('高级筛选通过 f 参数生效', () => {
    const f = JSON.stringify({ combinator: 'and', conditions: [{ id: 'a', field: 'email', operator: 'startsWith', value: 'user2' }] })
    const r = queryUsers(users, params(`f=${encodeURIComponent(f)}`))
    expect(r.total).toBe(users.filter((u) => u.email.startsWith('user2')).length)
  })
  it('日期条件按用户时区计算（UTC 的 1 月 2 日 00:00 在东八区是 8 点，仍是 1 月 2 日）', () => {
    const f = JSON.stringify({ combinator: 'and', conditions: [{ id: 'a', field: 'createdAt', operator: 'on', value: '2026-01-02' }] })
    expect(queryUsers(users, params(`f=${encodeURIComponent(f)}&tz=-480`)).items.map((u) => u.id)).toEqual(['u001'])
    // 西八区（tz=480）：同一时刻是 1 月 1 日 16:00
    expect(queryUsers(users, params(`f=${encodeURIComponent(f)}&tz=480`)).items.map((u) => u.id)).toEqual(['u002'])
  })
})

describe('queryUsers / 排序', () => {
  it('升序与降序', () => {
    expect(queryUsers(users, params('sort=createdAt.asc')).items[0].id).toBe('u001')
    expect(queryUsers(users, params('sort=createdAt.desc')).items[0].id).toBe('u025')
  })
  it('空值始终排最后，不随方向翻转', () => {
    const asc = queryUsers(users, params('sort=lastActiveAt.asc&size=50')).items
    const desc = queryUsers(users, params('sort=lastActiveAt.desc&size=50')).items
    expect(asc.slice(0, 2).map((u) => u.id)).toEqual(['u001', 'u004'])
    expect(desc.slice(0, 2).map((u) => u.id)).toEqual(['u004', 'u001'])
    expect(asc.at(-1)?.lastActiveAt).toBeNull()
    expect(desc.at(-1)?.lastActiveAt).toBeNull()
  })
  it('排序值相同时以 id 兜底，保证分页稳定', () => {
    const a = queryUsers(users, params('sort=role.asc&page=1&size=10')).items
    const b = queryUsers(users, params('sort=role.asc&page=1&size=10')).items
    expect(a.map((u) => u.id)).toEqual(b.map((u) => u.id))
  })
})

describe('queryUsers / 分面计数', () => {
  it('统计时忽略自身维度的筛选', () => {
    const r = queryUsers(users, params('role=admin'))
    expect(r.facets.role).toMatchObject({ admin: 2, editor: 22, viewer: 1 })
    expect(r.facets.status.invited).toBe(1)
  })
  it('其他维度的筛选会影响计数', () => {
    const r = queryUsers(users, params('status=invited'))
    expect(r.facets.role).toMatchObject({ admin: 1, editor: 1, viewer: 0 })
  })
})
