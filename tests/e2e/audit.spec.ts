import { readFile } from 'node:fs/promises'

import { expect, test, type Page } from '@playwright/test'

const unique = () => `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
const rows = (page: Page) => page.locator('.data-table__row')
const input = (name: string, id: string) => ({ name, email: `${id}@example.com`, role: 'viewer', status: 'active', department: 'product' })
const search = (page: Page) => page.getByRole('searchbox', { name: '搜索用户姓名或邮箱' })

async function create(page: Page, name: string, id: string) {
  const response = await page.request.post('/api/users', { data: input(name, id) })
  return ((await response.json()) as { id: string }).id
}

test('从菜单进入；编辑用户后出现记录，详情里能看到修改前后的内容', async ({ page }) => {
  const id = unique()
  const userId = await create(page, '日志甲', id)
  await page.request.patch(`/api/users/${userId}`, { data: { role: 'editor', bio: '不应出现的备注' } })
  await page.goto('/dashboard')
  await page.getByRole('link', { name: '操作日志' }).first().click()
  await expect(page.getByRole('heading', { name: '操作日志' })).toBeVisible()

  await search(page).fill(id)
  await expect(rows(page)).toHaveCount(2)
  await expect(rows(page).first()).toContainText('编辑用户')
  await expect(rows(page).first()).toContainText('角色、备注')
  await expect(rows(page).nth(1)).toContainText('新建用户')

  await page.getByRole('button', { name: '查看详情：编辑用户，日志甲' }).click()
  const dialog = page.getByRole('dialog', { name: '编辑用户' })
  await expect(dialog.getByRole('row', { name: '角色 访客 编辑' })).toBeVisible()
  await expect(dialog.getByText(`${id}@example.com`)).toBeVisible()
  await expect(dialog.getByRole('row', { name: /备注/ })).toContainText('日志不保存具体内容')
  await expect(page.getByText('不应出现的备注')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: '查看详情：编辑用户，日志甲' })).toBeFocused()
  await page.request.delete(`/api/users/${userId}`)
})

test('按类型与日期筛选，条件写入网址，刷新后保留，可以重置', async ({ page }) => {
  const id = unique()
  await page.request.delete(`/api/users/${await create(page, '日志乙', id)}`)
  await page.goto(`/audit?q=${id}`)
  await expect(rows(page)).toHaveCount(2)

  await page.getByRole('button', { name: '操作类型', exact: true }).click()
  await page.getByRole('menuitemcheckbox', { name: /删除用户/ }).click()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/action=user-delete/)
  await expect(rows(page)).toHaveCount(1)

  await page.getByRole('button', { name: '全部时间' }).click()
  await page.getByRole('button', { name: '今天' }).click()
  await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/)
  await expect(rows(page)).toHaveCount(1)
  await page.reload()
  await expect(rows(page)).toHaveCount(1)
  await expect(page.getByRole('button', { name: '全部时间' })).toHaveCount(0)

  // 早于这条记录的日期里没有结果
  await page.goto(`/audit?q=${id}&from=2020-01-01&to=2020-01-31`)
  await expect(page.getByText('没有找到匹配的数据')).toBeVisible()
  await page.getByRole('button', { name: '重置', exact: true }).click()
  await expect(page).toHaveURL(/\/audit$/)
  await expect(search(page)).toHaveValue('')
  await expect(rows(page).first()).toBeVisible()
})

test('批量操作只记一条，列出全部对象；可以导出', async ({ page }) => {
  const id = unique()
  await page.request.post('/api/users/import', { data: { rows: [input('批量甲', `${id}-a`), input('批量乙', `${id}-b`)] } })
  await page.goto(`/audit?q=${id}`)
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page)).toContainText('批量甲 等 2 人')
  await page.getByRole('button', { name: /查看详情/ }).click()
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(2)
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: '视图' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /导出 CSV/ }).click()
  const text = await readFile(await (await download).path(), 'utf8')
  expect(text).toContain('时间,操作类型,对象,改动内容,操作人')
  expect(text).toContain('导入用户,批量甲 等 2 人')

  const { items } = (await (await page.request.get(`/api/users?q=${id}`)).json()) as { items: { id: string }[] }
  await page.request.delete('/api/users', { data: { ids: items.map((user) => user.id) } })
})

test('点「刷新」能看到新记录', async ({ page }) => {
  const id = unique()
  await page.goto(`/audit?q=${id}`)
  await expect(page.getByText('没有找到匹配的数据')).toBeVisible()
  const userId = await create(page, '日志丙', id)
  await page.getByRole('button', { name: '刷新' }).click()
  await expect(rows(page)).toHaveCount(1)
  await page.request.delete(`/api/users/${userId}`)
})

test('手机宽度：页面与详情弹窗没有横向溢出', async ({ page }) => {
  const id = unique()
  const userId = await create(page, '日志丁', id)
  await page.request.patch(`/api/users/${userId}`, { data: { email: `${id}-${'long'.repeat(12)}@example.com`, role: 'admin' } })
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto(`/audit?q=${id}`)
  await expect(rows(page)).toHaveCount(2)
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(await overflow()).toBeLessThanOrEqual(0)
  await page.getByRole('button', { name: /查看详情：编辑用户/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const box = (await dialog.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(375)
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y + box.height).toBeLessThanOrEqual(700)
  await page.request.delete(`/api/users/${userId}`)
})
