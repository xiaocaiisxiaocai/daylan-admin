import { readFile } from 'node:fs/promises'

import { expect, test, type Locator, type Page, type Route } from '@playwright/test'

/** 防止误操作与误导：未保存提醒、多人编辑冲突、批量删除确认、数据不完整提示 */

const unique = () => `guard-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}@example.com`
const discard = (page: Page) => page.getByRole('alertdialog', { name: '放弃未保存的更改？' })
const wsName = (page: Page) => page.getByRole('textbox', { name: '工作区名称' })

async function openCreate(page: Page) {
  await page.goto('/users')
  await expect(async () => {
    if (!(await page.locator('#user-name').isVisible())) await page.locator('.page-header, .page').first().getByRole('button', { name: '新建用户' }).first().click({ timeout: 1000 })
    await expect(page.locator('#user-name')).toBeVisible({ timeout: 1000 })
  }).toPass()
}

/** 改动设置并确认页面已识别为未保存 */
async function dirtySettings(page: Page) {
  await page.goto('/settings')
  await expect(async () => {
    await wsName(page).fill(`未保存 ${Math.random()}`)
    await expect(page.getByText('有未保存的更改')).toBeVisible({ timeout: 500 })
  }).toPass()
}

async function createUser(page: Page, name: string) {
  const response = await page.request.post('/api/users', { data: { name, email: unique(), role: 'viewer', status: 'active', department: 'product' } })
  return (await response.json()) as { id: string; email: string; version: number }
}

test.describe('未保存提醒', () => {
  test('用户表单：没填内容直接关闭；填了内容先询问，可以继续编辑或放弃', async ({ page }) => {
    await openCreate(page)
    await page.keyboard.press('Escape')
    await expect(page.locator('#user-name')).toHaveCount(0)

    await openCreate(page)
    await page.locator('#user-name').fill('写了一半')
    await page.keyboard.press('Escape')
    await expect(discard(page)).toBeVisible()
    await expect(discard(page).getByRole('button', { name: '继续编辑' })).toBeFocused()
    await discard(page).getByRole('button', { name: '继续编辑' }).click()
    await expect(discard(page)).toHaveCount(0)
    await expect(page.locator('#user-name')).toHaveValue('写了一半')

    await page.locator('.sheet-form').getByRole('button', { name: '取消' }).click()
    await discard(page).getByRole('button', { name: '放弃更改' }).click()
    await expect(page.locator('#user-name')).toHaveCount(0)
    await expect(discard(page)).toHaveCount(0)
  })

  test('设置页：点菜单先询问；继续编辑时留在原页，放弃后到达目标页', async ({ page }) => {
    await dirtySettings(page)
    const value = await wsName(page).inputValue()
    const link = page.getByRole('link', { name: '用户管理' }).first()
    await link.click()
    await discard(page).getByRole('button', { name: '继续编辑' }).click()
    await expect(page).toHaveURL(/\/settings$/)
    await expect(wsName(page)).toHaveValue(value)
    await link.click()
    await discard(page).getByRole('button', { name: '放弃更改' }).click()
    await expect(page).toHaveURL(/\/users$/)
  })

  test('命令面板跳转与浏览器后退也会询问', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(async () => {
      await page.getByRole('link', { name: '系统设置' }).first().click({ timeout: 1000 })
      await expect(page).toHaveURL(/\/settings$/, { timeout: 2000 })
    }).toPass()
    await wsName(page).fill('后退前的改动')
    await expect(page.getByText('有未保存的更改')).toBeVisible()

    await page.keyboard.press('Control+k')
    await page.getByRole('option', { name: '仪表盘' }).first().click()
    await discard(page).getByRole('button', { name: '继续编辑' }).click()
    await expect(page).toHaveURL(/\/settings$/)

    await page.evaluate(() => window.history.back())
    await expect(discard(page)).toBeVisible()
    await expect(page).toHaveURL(/\/settings$/)
    // 询问框打开时，下层页面对辅助技术隐藏，不能按角色查找
    await expect(page.locator('#ws-name')).toHaveValue('后退前的改动')
    await discard(page).getByRole('button', { name: '放弃更改' }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
  })

  test('刷新时使用浏览器自带的提示；没有改动时不打扰', async ({ page }) => {
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.accept()
    })
    await page.goto('/settings')
    await page.reload()
    expect(dialogs).toEqual([])
    await dirtySettings(page)
    await page.reload()
    expect(dialogs).toEqual(['beforeunload'])
  })
})

test.describe('多人同时编辑', () => {
  test('用户：提示冲突而不是覆盖；可载入最新内容，也可仍然保存', async ({ page }) => {
    const user = await createUser(page, '原名')
    try {
      await page.goto(`/users?q=${encodeURIComponent(user.email)}`)
      const open = async () => {
        await page.getByRole('button', { name: '行操作' }).click()
        await page.getByRole('menuitem', { name: '编辑' }).click()
      }
      await open()
      await page.request.patch(`/api/users/${user.id}`, { data: { name: '别人改的' } })
      await page.locator('#user-name').fill('我改的')
      await page.getByRole('button', { name: '保存更改' }).click()
      const alert = page.getByRole('alert').filter({ hasText: '内容已被其他人修改' })
      await expect(alert).toBeVisible()
      await expect(page.locator('#user-name')).toHaveValue('我改的')
      expect((await (await page.request.get(`/api/users?q=${user.email}`)).json()).items[0].name).toBe('别人改的')

      await alert.getByRole('button', { name: '载入最新内容' }).click()
      await expect(page.locator('#user-name')).toHaveValue('别人改的')
      await expect(alert).toHaveCount(0)

      await page.request.patch(`/api/users/${user.id}`, { data: { name: '又被改了' } })
      await page.locator('#user-name').fill('以我为准')
      await page.getByRole('button', { name: '保存更改' }).click()
      await alert.getByRole('button', { name: '仍然保存' }).click()
      await expect(page.locator('#user-name')).toHaveCount(0)
      expect((await (await page.request.get(`/api/users?q=${user.email}`)).json()).items[0].name).toBe('以我为准')
    } finally {
      await page.request.delete(`/api/users/${user.id}`)
    }
  })

  test('设置：提示冲突，载入最新内容后可以继续保存', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    const before = await (await page.request.get('/api/settings')).json()
    try {
      await dirtySettings(page)
      await page.request.put('/api/settings', { data: { ...before, name: '别人保存的' } })
      await page.getByRole('button', { name: '保存', exact: true }).click()
      // 不需要用户滚动就能看到，没有被吸底操作条盖住
      const [alert, bar] = [page.locator('.conflict-alert'), page.locator('.form-actions')]
      await expect(alert).toBeVisible()
      await expect(async () => {
        const [a, b] = [await alert.boundingBox(), await bar.boundingBox()]
        expect(a!.y + a!.height).toBeLessThanOrEqual(b!.y)
      }).toPass({ timeout: 5000 })
      await page.getByRole('button', { name: '载入最新内容' }).click()
      await expect(wsName(page)).toHaveValue('别人保存的')
      await expect(page.getByText('有未保存的更改')).toHaveCount(0)
      await wsName(page).fill('在最新内容上修改')
      await page.getByRole('button', { name: '保存', exact: true }).click()
      await expect(page.getByText('设置已保存')).toBeVisible()
      expect((await (await page.request.get('/api/settings')).json()).name).toBe('在最新内容上修改')
    } finally {
      await page.request.put('/api/settings', { data: before })
    }
  })

  test('接口：版本过期返回 412 与当前内容，不带版本时照常保存', async ({ page }) => {
    const user = await createUser(page, '接口')
    try {
      const url = `/api/users/${user.id}`
      const ok = await page.request.patch(url, { data: { name: '一' }, headers: { 'If-Match': `"${user.version}"` } })
      expect((await ok.json()).version).toBe(user.version + 1)
      const stale = await page.request.patch(url, { data: { name: '二' }, headers: { 'If-Match': `"${user.version}"` } })
      expect(stale.status()).toBe(412)
      expect((await stale.json()).current).toMatchObject({ name: '一', version: user.version + 1 })
      expect((await page.request.patch(url, { data: { name: '三' } })).status()).toBe(200)
    } finally {
      await page.request.delete(`/api/users/${user.id}`)
    }
  })
})

test('批量删除：取消保留勾选；输入数量才能确认；删除后可以撤销', async ({ page }) => {
  const tag = Math.random().toString(36).slice(2, 8)
  const users = [await createUser(page, `批量${tag}甲`), await createUser(page, `批量${tag}乙`)]
  try {
    await page.goto(`/users?q=${tag}`)
    const rows = page.locator('.data-table__row')
    await expect(rows).toHaveCount(2)
    await page.getByRole('checkbox', { name: '全选当前页' }).click()
    const bulk = page.getByRole('region', { name: /已选/ })
    const dialog = page.getByRole('alertdialog')
    await bulk.getByRole('button', { name: '删除' }).click()
    await dialog.getByRole('button', { name: '取消' }).click()
    await expect(page.locator('.data-table__row[data-state=selected]')).toHaveCount(2)

    await bulk.getByRole('button', { name: '删除' }).click()
    const input = dialog.getByRole('textbox', { name: '输入 2 以确认' })
    await expect(input).toBeFocused()
    await expect(dialog.getByRole('button', { name: '删除' })).toBeDisabled()
    await input.fill('3')
    await page.keyboard.press('Enter')
    await expect(rows).toHaveCount(2)
    await input.fill('2')
    await page.keyboard.press('Enter')
    await expect(rows).toHaveCount(0)
    await expect(bulk).toHaveCount(0)
    await page.getByRole('button', { name: '撤销' }).click()
    await expect(rows).toHaveCount(2)
  } finally {
    const left = (await (await page.request.get(`/api/users?q=${tag}`)).json()).items as { id: string }[]
    if (left.length) await page.request.delete('/api/users', { data: { ids: left.map((user) => user.id) } })
    expect(users).toHaveLength(2)
  }
})

test('用户表单：提交出错时聚焦第一个错误字段，错误文字与输入框关联', async ({ page }) => {
  await openCreate(page)
  const submit = page.locator('.sheet-form').getByRole('button', { name: '新建用户' })
  await submit.click()
  await expect(page.locator('#user-name')).toBeFocused()
  await expect(page.locator('#user-name')).toHaveAccessibleDescription('请输入姓名')
  await page.locator('#user-name').fill('测试')
  await submit.click()
  await expect(page.locator('#user-email')).toBeFocused()
  await expect(page.locator('#user-email')).toHaveAccessibleDescription('请输入有效的邮箱地址')
})

test('错误提示不会自动消失；重试成功后旧错误收起', async ({ page }) => {
  const before = await (await page.request.get('/api/settings')).json()
  try {
    await page.route('**/api/settings', (route) => route.fulfill({ status: 500, json: {} }))
    await dirtySettings(page)
    await page.getByRole('button', { name: '保存', exact: true }).click()
    const error = page.getByText('服务器出错了，请稍后重试。')
    await expect(error).toBeVisible()
    // 普通提示 4 秒后消失
    await page.waitForTimeout(7000)
    await expect(error).toBeVisible()
    await page.unroute('**/api/settings')
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByText('设置已保存')).toBeVisible()
    await expect(error).toHaveCount(0)
  } finally {
    await page.request.put('/api/settings', { data: before })
  }
})

test('导出数据不完整时说明，而不是提示成功', async ({ page }) => {
  await page.route(/\/api\/users\?.*all=1/, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), total: 12_345 } })
  })
  await page.goto('/users')
  await expect(page.locator('.data-table__row').first()).toBeVisible()
  await page.getByRole('button', { name: '视图' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: /导出/ }).or(page.getByRole('button', { name: /导出/ })).first().click()
  await download
  await expect(page.getByText(/数据不完整：共 12345 行/)).toBeVisible()
  await expect(page.getByText(/^已导出/)).toHaveCount(0)
})

test('仪表盘导出当前时间范围的每日数据', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(async () => {
    await page.getByRole('button', { name: '近 7 天' }).click()
    await expect(page.getByRole('button', { name: '近 7 天' })).toHaveAttribute('aria-pressed', 'true', { timeout: 500 })
  }).toPass()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出趋势数据' }).click()])
  expect(download.suggestedFilename()).toBe('营收趋势-近 7 天.csv')
  const lines = (await readFile(await download.path(), 'utf8')).replace('\uFEFF', '').split('\r\n')
  expect(lines[0]).toBe('日期,营收,订单')
  expect(lines).toHaveLength(8)
  expect(lines[1]).toMatch(/^\d{4}-\d{2}-\d{2},\d+,\d+$/)
})

test('未生效的安全选项有说明；删除工作区不会谎称成功', async ({ page }) => {
  await page.goto('/settings?tab=security')
  await expect(page.getByText('示例选项，尚未生效')).toBeVisible()
  await expect(async () => {
    await page.getByRole('button', { name: '删除工作区' }).click()
    await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 1000 })
  }).toPass()
  await page.getByRole('alertdialog').getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('这是示例操作，没有删除任何数据')).toBeVisible()
})

test('侧边栏列表的直接子元素都是列表项', async ({ page }) => {
  await page.goto('/dashboard')
  const wrong = await page.locator('[data-sidebar="menu"]').evaluateAll((lists) => lists.flatMap((list) => [...list.children].filter((child) => child.tagName !== 'LI')).length)
  expect(wrong).toBe(0)
})

for (const [width, height] of [
  [375, 800],
  [1280, 600],
  [1280, 1200],
]) {
  test(`错误提示不遮挡保存按钮（${width}×${height}）`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const fail = (route: Route) => (route.request().method() === 'GET' ? route.fallback() : route.fulfill({ status: 500, json: {} }))
    await page.route('**/api/settings', fail)
    await page.route('**/api/users', fail)
    const error = page.locator('[data-sonner-toast]').filter({ hasText: '服务器出错了' })
    /** 等提示停稳后，它的下边缘应在按钮上边缘之上 */
    const clear = async (button: Locator) => {
      await expect(error).toBeVisible()
      await expect(async () => {
        const [toast, target] = [await error.boundingBox(), await button.boundingBox()]
        expect(toast!.y + toast!.height).toBeLessThanOrEqual(target!.y)
      }).toPass({ timeout: 5000 })
    }

    await dirtySettings(page)
    const save = page.getByRole('button', { name: '保存', exact: true })
    await save.click()
    await clear(save)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await clear(save)

    page.once('dialog', (dialog) => void dialog.accept())
    await openCreate(page)
    await page.locator('#user-name').fill('测试')
    await page.locator('#user-email').fill(unique())
    const submit = page.locator('.sheet-form').getByRole('button', { name: '新建用户' })
    await submit.click()
    await clear(submit)
  })
}
