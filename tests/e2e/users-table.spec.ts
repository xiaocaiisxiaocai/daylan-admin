import { expect, test, type Page } from '@playwright/test'

const rows = (page: Page) => page.locator('.data-table__row')
const summary = (page: Page) => page.locator('.data-table__summary')

async function totalOf(page: Page) {
  const text = (await summary(page).textContent()) ?? ''
  return Number(/(\d+)/.exec(text)?.[1])
}

test.beforeEach(async ({ page }) => {
  await page.goto('/users')
  await expect(rows(page).first()).toBeVisible()
})

test('首页只渲染一页数据，页脚显示总数与页码', async ({ page }) => {
  expect(await rows(page).count()).toBe(10)
  expect(await totalOf(page)).toBeGreaterThan(10)
  await expect(page.locator('.data-table__page-indicator')).toContainText('第 1 /')
})

test('翻页：点击下一页后 URL 带上页码，内容与首页不同，刷新后停留在同一页', async ({ page }) => {
  const firstPageName = await page.locator('.cell-identity__primary').first().textContent()
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.locator('.data-table__page-indicator')).toContainText('第 2 /')
  expect(await page.locator('.cell-identity__primary').first().textContent()).not.toBe(firstPageName)

  await page.reload()
  await expect(page.locator('.data-table__page-indicator')).toContainText('第 2 /')
})

test('每页条数：切换后页码回到第 1 页', async ({ page }) => {
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(page).toHaveURL(/page=2/)
  await page.getByRole('combobox', { name: '每页' }).click()
  await page.getByRole('option', { name: '20', exact: true }).click()
  await expect(page).toHaveURL(/size=20/)
  await expect(page).not.toHaveURL(/page=/)
  await expect.poll(() => rows(page).count()).toBe(20)
})

test('排序：通过列菜单升序，URL 与 aria-sort 同步，并回到第 1 页', async ({ page }) => {
  await page.getByRole('button', { name: '下一页' }).click()
  await page.getByRole('button', { name: '姓名 列操作' }).click()
  await page.getByRole('menuitem', { name: '升序' }).click()
  await expect(page).toHaveURL(/sort=name\.asc/)
  await expect(page).not.toHaveURL(/page=/)
  await expect(page.locator('th[aria-sort="ascending"]')).toContainText('姓名')
})

test('搜索：结果数量变化，清空后恢复', async ({ page }) => {
  const before = await totalOf(page)
  await page.getByRole('searchbox', { name: /搜索姓名/ }).fill('林知远')
  await expect(page).toHaveURL(/q=/)
  await expect.poll(() => totalOf(page)).toBeLessThan(before)
  await page.getByRole('searchbox', { name: /搜索姓名/ }).fill('')
  await expect.poll(() => totalOf(page)).toBe(before)
})

test('分面筛选：选择角色后只显示该角色，选项旁显示数量', async ({ page }) => {
  // 精确匹配：避免同时命中列头菜单按钮「角色 列操作」
  await page.getByRole('button', { name: '角色', exact: true }).click()
  await expect(page.getByRole('menuitemcheckbox').first()).toContainText(/\d+/)
  await page.getByRole('menuitemcheckbox', { name: /管理员/ }).click()
  await expect(page).toHaveURL(/role=admin/)
  await page.keyboard.press('Escape')
  // 第 1 列是勾选框、第 2 列是姓名，第 3 列是角色
  const roles = page.locator('.data-table__row td:nth-child(3)')
  await expect.poll(async () => (await roles.allTextContents()).every((text) => text.trim() === '管理员')).toBe(true)
  expect(await roles.count()).toBeGreaterThan(0)
})

test('高级筛选：添加条件后生效、显示标签、写入 URL，刷新后保留', async ({ page }) => {
  const before = await totalOf(page)
  await page.getByRole('button', { name: '高级筛选' }).click()
  await page.getByRole('button', { name: '添加条件' }).click()
  await page.getByRole('textbox', { name: '值' }).fill('林')
  await expect(page).toHaveURL(/f=/)
  await expect.poll(() => totalOf(page)).toBeLessThan(before)
  await page.keyboard.press('Escape')
  await expect(page.locator('.query-chip__text')).toContainText('姓名 包含 林')

  await page.reload()
  await expect(page.locator('.query-chip__text')).toContainText('姓名 包含 林')

  await page.getByRole('button', { name: /移除条件/ }).click()
  await expect(page).not.toHaveURL(/f=/)
  await expect.poll(() => totalOf(page)).toBe(before)
})

test('半成品条件不会触发筛选，结果保持不变', async ({ page }) => {
  const before = await totalOf(page)
  await page.getByRole('button', { name: '高级筛选' }).click()
  await page.getByRole('button', { name: '添加条件' }).click()
  await page.waitForTimeout(600)
  expect(await totalOf(page)).toBe(before)
  await expect(page).not.toHaveURL(/f=/)
})

test('复制整列：取回的是全部匹配行，而不是当前页', async ({ page }) => {
  const total = await totalOf(page)
  await page.getByRole('button', { name: '角色 列操作' }).click()
  await page.getByRole('menuitem', { name: '复制本列' }).click()
  await expect(page.locator('[data-sonner-toast]').first()).toContainText(`${total} 个值`)
})

test('勾选当前页后出现批量操作条；翻页后选择被清空', async ({ page }) => {
  await page.getByRole('checkbox', { name: '全选当前页' }).click()
  await expect(page.getByRole('region', { name: /已选/ })).toBeVisible()
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(page.getByRole('region', { name: /已选/ })).toHaveCount(0)
})

test('筛选后没有结果：显示「清空筛选」而不是新建引导', async ({ page }) => {
  await page.getByRole('searchbox', { name: /搜索姓名/ }).fill('这个人肯定不存在zzz')
  await expect(page.getByText('没有找到匹配的数据')).toBeVisible()
  await page.getByRole('button', { name: /清空筛选|重置/ }).first().click()
  await expect.poll(() => rows(page).count()).toBeGreaterThan(0)
})
