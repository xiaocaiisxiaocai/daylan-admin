import { expect, test } from '@playwright/test'

const token = process.env.ADMIN_TOKEN

test.describe('页面访问控制', () => {
  test.skip(!token, '未设置 ADMIN_TOKEN 时开发环境直接放行')
  // 其他用例靠全局的 Authorization 头通过校验，这里要模拟真实的未登录访客
  test.use({ extraHTTPHeaders: {} })

  test('未登录：页面在渲染前就跳转到登录页，接口返回 401', async ({ request }) => {
    for (const path of ['/dashboard', '/users?page=2', '/settings', '/components/advanced']) {
      const res = await request.get(path, { maxRedirects: 0 })
      expect(res.status(), path).toBe(307)
      const target = new URL(res.headers().location, 'http://localhost')
      expect(target.pathname).toBe('/login')
      expect(target.searchParams.get('next')).toBe(path)
    }
    // 没有登记到菜单的后台页面由布局兜底
    const unlisted = await request.get('/forbidden', { maxRedirects: 0 })
    expect(unlisted.status()).toBe(307)
    expect(unlisted.headers().location).toContain('/login')
    for (const path of ['/api/users', '/api/settings']) expect((await request.get(path)).status(), path).toBe(401)
    // 登录页自身与静态资源不受影响
    expect((await request.get('/login', { maxRedirects: 0 })).status()).toBe(200)
    expect((await request.get('/icon.svg', { maxRedirects: 0 })).status()).toBe(200)
  })

  test('登录后回到原页面；退出后复制走的会话也失效', async ({ page, playwright, baseURL }) => {
    await page.goto('/users?page=2')
    await expect(page).toHaveURL(/\/login\?next=/)
    const field = page.locator('#admin-token')
    await expect(async () => {
      await field.fill(token as string)
      await expect(page.getByRole('button', { name: '登录', exact: true })).toBeEnabled({ timeout: 500 })
    }).toPass()
    await page.getByRole('button', { name: '登录', exact: true }).click()
    await expect(page).toHaveURL(/\/users\?page=2$/)
    await expect(page.locator('.data-table__row').first()).toBeVisible()

    const session = (await page.context().cookies()).find((cookie) => cookie.name === 'admin_session')
    const stolen = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Cookie: `admin_session=${session?.value}` },
    })
    expect((await stolen.get('/api/users')).status()).toBe(200)

    await page.locator('.nav-user__trigger').click()
    await page.getByRole('menuitem', { name: '退出登录' }).click()
    await expect(page).toHaveURL(/\/login$/)

    expect((await stolen.get('/api/users')).status()).toBe(401)
    const replay = await stolen.get('/dashboard', { maxRedirects: 0 })
    expect(replay.status()).toBe(307)
    await stolen.dispose()
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/)
  })
})
