import { expect, test } from '@playwright/test'

type ListResponse = {
  items: { id: string; name: string; email: string; role: string; status: string; createdAt: string }[]
  total: number
  page: number
  pageSize: number
  facets: { role: Record<string, number>; status: Record<string, number> }
}

const unique = () => `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
const newUser = (email: string) => ({
  name: '测试用户',
  email,
  role: 'viewer',
  status: 'active',
  department: 'product',
})

test.describe('GET /api/users', () => {
  test('返回分页结构与分面计数', async ({ request }) => {
    const res = await request.get('/api/users?size=5')
    expect(res.status()).toBe(200)
    expect(res.headers()['cache-control']).toContain('no-store')
    const body = (await res.json()) as ListResponse
    expect(body.items.length).toBeLessThanOrEqual(5)
    expect(body.total).toBeGreaterThanOrEqual(body.items.length)
    expect(body.pageSize).toBe(5)
    expect(Object.keys(body.facets.role).sort()).toEqual(['admin', 'editor', 'viewer'])
  })

  test('翻页：不同页没有重复的行', async ({ request }) => {
    const first = (await (await request.get('/api/users?size=5&page=1')).json()) as ListResponse
    const second = (await (await request.get('/api/users?size=5&page=2')).json()) as ListResponse
    const ids = new Set(first.items.map((u) => u.id))
    expect(second.items.every((u) => !ids.has(u.id))).toBe(true)
  })

  test('排序：按姓名升序与降序互为逆序', async ({ request }) => {
    const all = 'size=100'
    const asc = (await (await request.get(`/api/users?${all}&sort=name.asc`)).json()) as ListResponse
    const desc = (await (await request.get(`/api/users?${all}&sort=name.desc`)).json()) as ListResponse
    expect(asc.items.map((u) => u.id)).toEqual(desc.items.map((u) => u.id).reverse())
  })

  test('非法参数不会报错：页大小被限制、未知排序字段被忽略', async ({ request }) => {
    const res = await request.get('/api/users?size=999999&page=-3&sort=password.asc&role=root&f=%7Bbroken')
    expect(res.status()).toBe(200)
    const body = (await res.json()) as ListResponse
    expect(body.items.length).toBeLessThanOrEqual(100)
    expect(body.page).toBe(1)
  })

  test('搜索与分面筛选', async ({ request }) => {
    const email = `${unique()}@example.com`
    const created = await request.post('/api/users', { data: newUser(email) })
    expect(created.status()).toBe(201)
    const { id } = (await created.json()) as { id: string }
    try {
      const hit = (await (await request.get(`/api/users?q=${encodeURIComponent(email)}`)).json()) as ListResponse
      expect(hit.total).toBe(1)
      const miss = (await (await request.get(`/api/users?q=${encodeURIComponent(email)}&role=admin`)).json()) as ListResponse
      expect(miss.total).toBe(0)
    } finally {
      await request.delete(`/api/users/${id}`)
    }
  })

  test('导出：all=1 返回全部匹配行', async ({ request }) => {
    const all = (await (await request.get('/api/users?all=1')).json()) as ListResponse
    expect(all.items.length).toBe(all.total)
  })
})

test.describe('写接口校验', () => {
  test('无效输入返回 422，重复邮箱返回 409', async ({ request }) => {
    const invalid = await request.post('/api/users', { data: { name: '', email: 'not-an-email' } })
    expect(invalid.status()).toBe(422)

    const email = `${unique()}@example.com`
    const first = await request.post('/api/users', { data: newUser(email) })
    expect(first.status()).toBe(201)
    const { id } = (await first.json()) as { id: string }
    try {
      const duplicate = await request.post('/api/users', { data: newUser(email) })
      expect(duplicate.status()).toBe(409)
    } finally {
      await request.delete(`/api/users/${id}`)
    }
  })

  test('编辑：只更新传入的字段，空字符串表示清空', async ({ request }) => {
    const email = `${unique()}@example.com`
    const created = await request.post('/api/users', { data: { ...newUser(email), phone: '13800001000', bio: '简介' } })
    const { id } = (await created.json()) as { id: string }
    try {
      const renamed = await (await request.patch(`/api/users/${id}`, { data: { name: '改名' } })).json()
      expect(renamed).toMatchObject({ name: '改名', email, phone: '13800001000', bio: '简介' })
      const cleared = await (await request.patch(`/api/users/${id}`, { data: { phone: '' } })).json()
      expect(cleared.phone).toBeUndefined()
      expect(cleared.bio).toBe('简介')
    } finally {
      await request.delete(`/api/users/${id}`)
    }
  })

  test('批量删除限制数量，删除不存在的资源返回 404', async ({ request }) => {
    const tooMany = await request.delete('/api/users', { data: { ids: Array.from({ length: 101 }, (_, i) => `x${i}`) } })
    expect(tooMany.status()).toBe(422)
    const missing = await request.delete('/api/users/does-not-exist')
    expect(missing.status()).toBe(404)
  })
})
