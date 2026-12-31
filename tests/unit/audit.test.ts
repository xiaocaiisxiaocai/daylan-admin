import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GET } from '@/app/api/audit/route'
import { PUT as saveSettings } from '@/app/api/settings/route'
import { DELETE as deleteOne, PATCH } from '@/app/api/users/[id]/route'
import { POST as importUsers } from '@/app/api/users/import/route'
import { DELETE as deleteMany, POST as createUser } from '@/app/api/users/route'
import { diffSettings, diffUser } from '@/lib/audit/diff'
import { auditApiSearch, formatDay, parseAuditFilters, parseAuditListParams, parseDay, queryAudit, type AuditListResult } from '@/lib/audit/list'
import { AUDIT_MAX_ENTRIES, AUDIT_MAX_TARGETS, type AuditEntry } from '@/lib/audit/schema'
import { listAudit } from '@/lib/audit/store'
import { resetRateLimits } from '@/lib/rate-limit'
import { defaultSettings } from '@/lib/settings/schema'
import { getSettings } from '@/lib/settings/store'
import type { User } from '@/lib/users/schema'
import { deleteUsers, listUsers } from '@/lib/users/store'

// 测试环境没有 react-server 条件，server-only 会直接报错
vi.mock('server-only', () => ({}))

const send = (method: string, body?: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost/api', { method, headers: { authorization: 'Bearer s3cret', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
const EMAILS: Record<string, string> = { 甲: 'jia', 乙: 'yi', 丁: 'ding' }
const input = (name: string, extra = {}) => ({ name, email: `${EMAILS[name] ?? name}@audit.test`, phone: '', role: 'viewer', status: 'active', department: 'product', bio: '', ...extra })
const create = async (name: string) => {
  const response = await createUser(send('POST', input(name)))
  expect(response.status).toBe(201)
  return (await response.json()) as User
}
const context = (id: string) => ({ params: Promise.resolve({ id }) })
const query = async (search = '') =>
  (await (await GET(new Request(`http://localhost/api/audit?${search}`, { headers: { authorization: 'Bearer s3cret' } }))).json()) as AuditListResult

beforeEach(() => {
  resetRateLimits()
  vi.stubEnv('ADMIN_TOKEN', 's3cret')
  ;(listAudit() as AuditEntry[]).length = 0
})
afterEach(() => {
  vi.unstubAllEnvs()
  deleteUsers(listUsers().filter((user) => user.email.endsWith('@audit.test')).map((user) => user.id))
})

describe('各写接口记录日志', () => {
  it('新建、编辑、删除各记一条，保存当时的姓名与邮箱，从新到旧排列', async () => {
    const user = await create('甲')
    await PATCH(send('PATCH', { name: '乙', bio: '私密内容' }), context(user.id))
    await deleteOne(send('DELETE'), context(user.id))
    const { items } = await query()
    expect(items.map(({ action, actor, targets }) => [action, actor, targets])).toEqual([
      ['user-delete', 'admin', [{ id: user.id, name: '乙', email: 'jia@audit.test' }]],
      ['user-update', 'admin', [{ id: user.id, name: '乙', email: 'jia@audit.test' }]],
      ['user-create', 'admin', [{ id: user.id, name: '甲', email: 'jia@audit.test' }]],
    ])
    // 备注只记「改过」，内容不进日志
    expect(items[1].changes).toEqual([{ field: 'name', from: '甲', to: '乙' }, { field: 'bio' }])
    expect(JSON.stringify(items)).not.toContain('私密内容')
  })
  it('批量删除与导入各只记一条', async () => {
    await importUsers(send('POST', { rows: [input('a'), input('b')] }))
    const ids = listUsers().filter((user) => user.email.endsWith('@audit.test')).map((user) => user.id)
    await deleteMany(send('DELETE', { ids: [...ids, ...ids, 'missing'] }))
    const { items } = await query()
    expect(items.map(({ action, count, targets }) => [action, count, targets.map((target) => target.name)])).toEqual([
      ['user-delete', 2, ['a', 'b']],
      ['user-import', 2, ['a', 'b']],
    ])
  })
  it('修改设置记下改动的字段', async () => {
    const { version, ...current } = getSettings()
    await saveSettings(send('PUT', { ...current, twoFactor: !current.twoFactor, ipAllowlist: '10.0.0.1' }, { 'if-match': `"${version}"` }))
    const { items } = await query()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ action: 'settings-update', count: 0, targets: [] })
    expect(items[0].changes).toEqual([{ field: 'twoFactor', from: current.twoFactor, to: !current.twoFactor }, { field: 'ipAllowlist' }])
  })
  it('没有成功、没有实际改动、只检查的请求都不记录', async () => {
    const user = await create('甲')
    ;(listAudit() as AuditEntry[]).length = 0
    const responses = [
      await createUser(send('POST', input('甲'))),
      await createUser(send('POST', { name: '' })),
      await createUser(send('POST', input('乙'), { authorization: 'Bearer wrong' })),
      await PATCH(send('PATCH', { name: '甲', phone: '' }), context(user.id)),
      await PATCH(send('PATCH', { name: '丙' }), context('missing')),
      await deleteOne(send('DELETE'), context('missing')),
      await deleteMany(send('DELETE', { ids: ['missing'] })),
      await importUsers(send('POST', { rows: [input('丁')], dryRun: true })),
      await importUsers(send('POST', { rows: [input('丁'), input('甲')] })),
    ]
    // 逐个确认走到了预期的分支，否则「没有记录」可能只是请求本身写错了
    expect(responses.map((response) => response.status)).toEqual([409, 422, 401, 200, 404, 404, 200, 200, 422])
    expect(listAudit()).toEqual([])
  })
  it('未登录不能查看', async () => {
    expect((await GET(new Request('http://localhost/api/audit'))).status).toBe(401)
  })
  it('超过上限时丢弃最早的记录', async () => {
    const entries = listAudit() as AuditEntry[]
    for (let index = 0; index < AUDIT_MAX_ENTRIES; index++) entries.push(entry(-index, { action: 'user-delete' }))
    await create('甲')
    expect(entries).toHaveLength(AUDIT_MAX_ENTRIES)
    expect(entries[0].action).toBe('user-create')
  })
})

function entry(id: number, extra: Partial<AuditEntry> = {}): AuditEntry {
  return { id, at: '2026-03-10T00:00:00.000Z', action: 'user-create', actor: 'admin', targets: [], count: 0, changes: [], ...extra }
}
const target = (name: string) => ({ id: name, name, email: `${name}@x.com` })
const params = (search: string) => parseAuditListParams(new URLSearchParams(search))

describe('筛选与分页', () => {
  const entries = [
    entry(4, { at: '2026-03-12T00:00:00.000Z', action: 'user-delete', targets: [target('Bob'), target('Amy')], count: 2 }),
    entry(3, { at: '2026-03-11T00:00:00.000Z', targets: [target('Amy')], count: 1 }),
    entry(2, { at: '2026-03-10T00:00:00.000Z', action: 'settings-update' }),
  ]
  const ids = (search: string) => queryAudit(entries, params(search)).items.map((item) => item.id)

  it('按类型、对象、时间筛选；时间含开始不含结束', () => {
    expect(ids('action=user-delete,nope')).toEqual([4])
    expect(ids('q=AMY@x')).toEqual([4, 3])
    expect(ids(`since=${Date.parse('2026-03-10T00:00:00.000Z')}&until=${Date.parse('2026-03-12T00:00:00.000Z')}`)).toEqual([3, 2])
    expect(ids('since=abc&until=-1')).toEqual([4, 3, 2])
  })
  it('类型数量不受类型筛选本身影响', () => {
    const { facets, total } = queryAudit(entries, params('action=user-delete&q=amy'))
    expect(total).toBe(1)
    expect(facets.action).toEqual({ 'user-create': 1, 'user-update': 0, 'user-delete': 1, 'user-import': 0, 'settings-update': 0 })
  })
  it('页码越界回到最后一页；导出忽略分页', () => {
    expect(queryAudit(entries, params('size=2&page=9'))).toMatchObject({ page: 2, total: 3, items: [{ id: 2 }] })
    expect(ids('size=1&all=1')).toEqual([4, 3, 2])
    expect(queryAudit([], params('page=3'))).toMatchObject({ page: 1, total: 0, items: [] })
  })
  it('对象很多时只返回前一部分，但仍能搜到后面的人', () => {
    const many = [entry(1, { targets: Array.from({ length: 300 }, (_, index) => target(`p${index}`)), count: 300 })]
    const { items } = queryAudit(many, params('q=p299@'))
    expect(items[0].targets).toHaveLength(AUDIT_MAX_TARGETS)
    expect(items[0].count).toBe(300)
    expect(many[0].targets).toHaveLength(300)
  })
})

describe('日期条件', () => {
  it('不存在的日期不生效', () => {
    expect(parseDay('2026-02-30')).toBeNull()
    expect(parseDay('2026-2-3')).toBeNull()
    expect(parseAuditFilters(new URLSearchParams('from=2026-02-30&to=x'))).toMatchObject({ from: null, to: null })
  })
  it('按本地日历日换算：结束日期包含当天', () => {
    const search = new URLSearchParams(auditApiSearch(parseAuditFilters(new URLSearchParams('from=2026-03-01&to=2026-03-31'))))
    expect(Number(search.get('since'))).toBe(new Date(2026, 2, 1).getTime())
    expect(Number(search.get('until'))).toBe(new Date(2026, 3, 1).getTime())
    expect(formatDay(new Date(2026, 2, 9))).toBe('2026-03-09')
  })
})

describe('比较改动', () => {
  const user = { ...listUsers()[0], phone: undefined, bio: undefined }
  it('未填写的字段是 undefined 还是空串都不算改动', () => {
    expect(diffUser(user, { ...user, phone: '', version: 9 })).toEqual([])
    expect(diffUser(user, { ...user, phone: '13800138000' })).toEqual([{ field: 'phone', from: null, to: '13800138000' }])
  })
  it('开关从开到关也能识别', () => {
    expect(diffSettings(defaultSettings, { ...defaultSettings, notifyEmail: false })).toEqual([{ field: 'notifyEmail', from: true, to: false }])
  })
})
