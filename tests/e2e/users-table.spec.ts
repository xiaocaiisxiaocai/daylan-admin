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

/** 以下用例必须逐字输入：fill() 一次写入整段文字，测不出「输入被旧值冲掉」 */
test.describe('搜索框逐字输入', () => {
  const search = (page: Page) => page.getByRole('searchbox', { name: /搜索姓名/ })

  /** 等到输入能触发搜索，说明 hydration 已完成 */
  test.beforeEach(async ({ page }) => {
    await search(page).click()
  })

  for (const latency of [0, 200]) {
    test(`网络延迟 ${latency}ms 时不丢字，停顿后才请求`, async ({ page }) => {
      const queried: string[] = []
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (url.pathname === '/api/users') queried.push(url.searchParams.get('q') ?? '')
      })
      await page.route('**/*', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, latency))
        await route.continue().catch(() => undefined)
      })
      await page.keyboard.type('zhi', { delay: 60 })
      // 第一段生效期间继续输入：旧值晚到时不能覆盖新输入
      await page.waitForTimeout(400)
      await page.keyboard.type('yuan', { delay: 60 })
      await expect(page).toHaveURL(/q=zhiyuan(&|$)/)
      await expect(search(page)).toHaveValue('zhiyuan')
      await page.waitForTimeout(500)
      await expect(search(page)).toHaveValue('zhiyuan')
      expect(queried.length).toBeLessThanOrEqual(3)
      expect(queried.at(-1)).toBe('zhiyuan')
    })
  }

  test('可以输入空格；回车立即生效', async ({ page }) => {
    await page.keyboard.type('a b', { delay: 400 })
    await expect(search(page)).toHaveValue('a b')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/q=a(\+|%20)b/)
    await expect(search(page)).toHaveValue('a b')
  })

  test('中文输入法组合期间不搜索拼音，选字后才搜索', async ({ page }) => {
    const queried: string[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.pathname === '/api/users') queried.push(url.searchParams.get('q') ?? '')
    })
    const cdp = await page.context().newCDPSession(page)
    for (const text of ['l', 'li', 'lin']) {
      await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length })
      await page.waitForTimeout(400)
    }
    await cdp.send('Input.insertText', { text: '林' })
    await expect(search(page)).toHaveValue('林')
    await expect.poll(() => queried.at(-1)).toBe('林')
    expect(queried).toEqual(['林'])
    await expect(search(page)).toHaveValue('林')
  })

  test('重置会丢弃尚未生效的输入', async ({ page }) => {
    await page.keyboard.type('林')
    await expect(page).toHaveURL(/q=/)
    await page.keyboard.type('xyz')
    await page.getByRole('button', { name: '重置', exact: true }).first().click()
    await expect(page).not.toHaveURL(/q=/)
    await page.waitForTimeout(600)
    await expect(search(page)).toHaveValue('')
    await expect(page).not.toHaveURL(/q=/)
  })
})

test.describe('加载失败', () => {
  const tooMany = { status: 429, json: { message: 'Too many requests' } }

  test('刷新失败时保留已有的行并用中文说明；重试后恢复', async ({ page }) => {
    // 只比较邮箱：「最近活跃」是会随时间变化的相对时间
    const emails = async () => (await page.locator('.data-table__row').allInnerTexts()).map((row) => /\S+@\S+/.exec(row)?.[0])
    const before = await emails()
    await page.route('**/api/users?*', (route) => route.fulfill(tooMany))
    await page.getByRole('button', { name: '下一页' }).click()
    const notice = page.locator('.data-table__stale')
    await expect(notice).toContainText('操作过于频繁')
    await expect(notice).toContainText('当前显示的是上一次加载的数据')
    await expect(page.getByText('Too many requests')).toHaveCount(0)
    expect(await emails()).toEqual(before)

    await page.unroute('**/api/users?*')
    await expect(async () => {
      if (await notice.isVisible()) await notice.getByRole('button', { name: '重试' }).click({ timeout: 1000 })
      await expect(notice).toHaveCount(0, { timeout: 2000 })
    }).toPass()
    await expect(page.locator('.data-table__page-indicator')).toContainText('第 2 /')
  })

  test('首次加载就失败时整表显示中文原因', async ({ page }) => {
    await page.route('**/api/users?*', (route) => route.fulfill(tooMany))
    await page.reload()
    await expect(page.getByText('数据加载失败')).toBeVisible()
    await expect(page.locator('.data-table__empty')).toContainText('操作过于频繁')
  })
})
