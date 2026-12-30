import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { POST } from '@/app/api/users/import/route'
import { resetRateLimits } from '@/lib/rate-limit'
import { USER_IMPORT_MAX } from '@/lib/users/schema'
import { parseUserListParams, queryUsers } from '@/lib/users/list'
import { deleteUsers, isEmailTaken, listUsers } from '@/lib/users/store'

// 测试环境没有 react-server 条件，server-only 会直接报错
vi.mock('server-only', () => ({}))

const user = (email: string, extra = {}) => ({ name: '导入用户', email, phone: '', role: 'viewer', status: 'invited', department: 'product', bio: '', ...extra })
const send = (body: unknown, token = 's3cret') =>
  POST(new Request('http://localhost/api/users/import', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(body) }))
const emails = () => listUsers().map((item) => item.email)

beforeEach(() => {
  resetRateLimits()
  vi.stubEnv('ADMIN_TOKEN', 's3cret')
})
afterEach(() => {
  vi.unstubAllEnvs()
  deleteUsers(listUsers().filter((item) => item.email.endsWith('@import.test')).map((item) => item.id))
})

describe('批量导入接口', () => {
  it('未登录时拒绝', async () => {
    expect((await send({ rows: [user('a@import.test')] }, 'wrong')).status).toBe(401)
    expect(isEmailTaken('a@import.test')).toBe(false)
  })
  it('全部写入，列表里的顺序与文件一致', async () => {
    const response = await send({ rows: [user('a@import.test'), user('B@import.test')] })
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ issues: [], created: 2 })
    expect(emails().slice(0, 2)).toEqual(['a@import.test', 'b@import.test'])
  })
  it('同一批用户在默认列表里保持文件顺序，不会因为创建时间相同而随机排列', async () => {
    const expected = Array.from({ length: 30 }, (_, index) => `${index}@import.test`)
    await send({ rows: expected.map((email) => user(email)) })
    const { items } = queryUsers(listUsers(), parseUserListParams(new URLSearchParams('q=import.test&size=100')))
    expect(items.map((item) => item.email)).toEqual(expected)
  })
  it('只要有一行有问题就一条都不写，并返回逐行原因', async () => {
    const taken = emails()[0]
    const response = await send({ rows: [user('a@import.test'), user(taken), user('A@import.test'), user('bad'), null] })
    expect(response.status).toBe(422)
    const { issues } = (await response.json()) as { issues: { index: number; key: string; message: string }[] }
    expect(issues.slice(0, 3)).toEqual([
      { index: 1, key: 'email', message: 'users.validation.emailTaken' },
      { index: 2, key: 'email', message: 'users.validation.emailTaken' },
      { index: 3, key: 'email', message: 'users.validation.emailInvalid' },
    ])
    expect(issues.at(-1)!.index).toBe(4)
    expect(isEmailTaken('a@import.test')).toBe(false)
  })
  it('dryRun 只检查不写入', async () => {
    const response = await send({ rows: [user('a@import.test')], dryRun: true })
    expect(await response.json()).toEqual({ issues: [], created: 0 })
    expect(isEmailTaken('a@import.test')).toBe(false)
  })
  it('空数据、超过上限、格式不对都返回 400', async () => {
    expect((await send({ rows: [] })).status).toBe(400)
    expect((await send({ rows: Array.from({ length: USER_IMPORT_MAX + 1 }, (_, index) => user(`${index}@import.test`)) })).status).toBe(400)
    expect((await send('x')).status).toBe(400)
  })
})
