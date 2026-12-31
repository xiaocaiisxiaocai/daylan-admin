import { readFile } from 'node:fs/promises'

import { expect, test, type Locator, type Page } from '@playwright/test'

const VIEW_KEY = 'admin-table-view:showcase-orders'
const table = (page: Page) => page.locator('.demo', { has: page.getByRole('heading', { name: 'DataTable+' }) }).locator('.data-table')
const rows = (page: Page) => table(page).locator('.data-table__row')
const toggles = (page: Page) => table(page).locator('.data-table__detail-toggle')
const details = (page: Page) => table(page).locator('.data-table__detail')
const total = (page: Page, label: string) => table(page).locator('.data-table__total-row', { hasText: label })
const number = (text: string | null) => Number((text ?? '').replace(/[^\d.-]/g, ''))
const numbers = async (cells: Locator) => (await cells.allTextContents()).map(number)
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** 列按表头名称定位，与列顺序无关 */
async function columnIndex(page: Page, name: string) {
  const heads = await table(page).locator('.data-table__head-row th').allTextContents()
  const index = heads.findIndex((text) => text.trim() === name)
  expect(index, name).toBeGreaterThanOrEqual(0)
  return index + 1
}
const column = async (page: Page, name: string) => rows(page).locator(`:scope > :nth-child(${await columnIndex(page, name)})`)
const totalCell = async (page: Page, label: string, name: string) => total(page, label).locator(`:scope > :nth-child(${await columnIndex(page, name)})`)

/** 水合完成前点击无效，重试到展开为止 */
async function expand(page: Page, index = 0) {
  await expect(async () => {
    const toggle = toggles(page).nth(index)
    if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true', { timeout: 500 })
  }).toPass()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/components/advanced')
  await expect(rows(page).first()).toBeVisible()
})

test('展开与收起：明细紧跟在该行下方，合计与订单一致，键盘可操作', async ({ page }) => {
  await expect(details(page)).toHaveCount(0)
  await expand(page)
  const row = table(page).locator('.data-table__row[data-expanded]')
  const id = ((await row.locator('.cell-code').textContent()) ?? '').trim()
  const group = table(page).getByRole('group', { name: `${id} 的明细` })
  await expect(group).toBeVisible()
  expect(await row.evaluate((element) => element.nextElementSibling?.className)).toContain('data-table__detail-row')
  expect(await toggles(page).first().getAttribute('aria-controls')).toBe(await group.getAttribute('id'))

  const amount = number(await row.locator(`:scope > :nth-child(${await columnIndex(page, '金额')})`).textContent())
  expect(sum(await numbers(group.locator('tbody td:last-child')))).toBe(amount)

  await toggles(page).first().press('Enter')
  await expect(details(page)).toHaveCount(0)
  await expect(toggles(page).first()).toBeFocused()
})

test('多行可以同时展开；翻页再回来仍然展开', async ({ page }) => {
  await expand(page, 0)
  await expand(page, 1)
  await expect(details(page)).toHaveCount(2)
  await table(page).getByRole('button', { name: '下一页' }).click()
  await expect(details(page)).toHaveCount(0)
  await table(page).getByRole('button', { name: '上一页' }).click()
  await expect(details(page)).toHaveCount(2)
})

test('不能展开的行没有按钮', async ({ page }) => {
  let single = 0
  for (;;) {
    const items = await numbers(await column(page, '件数'))
    const buttons = await rows(page).evaluateAll((list) => list.map((row) => Boolean(row.querySelector('.data-table__detail-toggle'))))
    expect(buttons).toEqual(items.map((count) => count > 1))
    single += items.filter((count) => count === 1).length
    const next = table(page).getByRole('button', { name: '下一页' })
    if (await next.isDisabled()) break
    const first = await rows(page).first().textContent()
    await next.click()
    await expect(rows(page).first()).not.toHaveText(first ?? '')
  }
  expect(single).toBeGreaterThan(0)
})

test('汇总行：小计等于当前页，合计等于全部页，并跟随筛选', async ({ page }) => {
  let all = 0
  const grand = number(await (await totalCell(page, '合计', '金额')).textContent())
  for (;;) {
    const amounts = sum(await numbers(await column(page, '金额')))
    expect(number(await (await totalCell(page, '本页小计', '金额')).textContent())).toBe(amounts)
    all += amounts
    const next = table(page).getByRole('button', { name: '下一页' })
    if (await next.isDisabled()) break
    const first = await rows(page).first().textContent()
    await next.click()
    await expect(rows(page).first()).not.toHaveText(first ?? '')
  }
  expect(all).toBe(grand)

  await table(page).getByRole('button', { name: '高级筛选' }).click()
  await page.getByRole('button', { name: '添加条件' }).click()
  await page.getByRole('textbox', { name: '值' }).fill('SO-20261105')
  await expect(rows(page)).toHaveCount(1)
  expect(number(await (await totalCell(page, '合计', '金额')).textContent())).toBe(sum(await numbers(await column(page, '金额'))))
  await page.getByRole('textbox', { name: '值' }).fill('不存在的订单')
  await expect(rows(page)).toHaveCount(0)
  await expect(table(page).locator('.data-table__total-row')).toHaveCount(0)
})

test('汇总列移到最前时，名称与数值都显示', async ({ page }) => {
  const grand = ((await (await totalCell(page, '合计', '金额')).textContent()) ?? '').trim()
  await page.evaluate(
    ([key, order]) => localStorage.setItem(key, order),
    [VIEW_KEY, JSON.stringify({ order: ['select', '__detail', 'amount', 'id', 'customer', 'channel', 'items', 'status', 'createdAt'] })],
  )
  await page.reload()
  await expect(async () => expect(await columnIndex(page, '金额')).toBe(3)).toPass()
  const cell = total(page, '合计').getByRole('rowheader')
  await expect(cell).toContainText('合计')
  await expect(cell).toContainText(grand)
})

test('以前保存过列顺序的用户，展开按钮仍在行首', async ({ page }) => {
  await page.evaluate(
    ([key, order]) => localStorage.setItem(key, order),
    [VIEW_KEY, JSON.stringify({ order: ['select', 'customer', 'id', 'channel', 'amount', 'items', 'status', 'createdAt'] })],
  )
  await page.reload()
  await expect(async () => expect(await columnIndex(page, '客户')).toBe(3)).toPass()
  expect(await columnIndex(page, '明细')).toBe(2)
})

test('导出不包含明细与汇总行', async ({ page }) => {
  await expand(page)
  await table(page).getByRole('button', { name: '视图' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /导出 CSV/ }).click()
  const lines = (await readFile(await (await download).path(), 'utf8')).replace('\uFEFF', '').trim().split('\r\n')
  expect(lines[0]).toBe('订单号,客户,渠道,金额,件数,状态,下单日期')
  expect(lines).toHaveLength(43)
  expect(lines.join('\n')).not.toMatch(/合计|小计|标准版授权/)
})

test('高级筛选后可以翻页，页面不会卡死', async ({ page }) => {
  await table(page).getByRole('button', { name: '高级筛选' }).click()
  await page.getByRole('button', { name: '添加条件' }).click()
  await page.getByRole('textbox', { name: '值' }).fill('SO-')
  await page.keyboard.press('Escape')
  await expect(table(page).locator('.query-chip__text')).toContainText('SO-')
  await table(page).getByRole('button', { name: '下一页' }).click()
  await expect(table(page).locator('.data-table__page-indicator')).toHaveText(/第 2 \/ 6 页/)
  // 重置页码发生在下一个微任务，稍等再确认没有被改回第一页
  await page.waitForTimeout(300)
  await expect(table(page).locator('.data-table__page-indicator')).toHaveText(/第 2 \/ 6 页/)
})

test('375px 宽度：固定列不会占满屏幕，仍能看到其他列', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const frame = (await table(page).locator('.data-table__frame').boundingBox())!
  const pinned = await rows(page).first().locator('.data-table__cell--sticky').evaluateAll((cells) => cells.reduce((width, cell) => width + cell.getBoundingClientRect().width, 0))
  expect(frame.width - pinned).toBeGreaterThan(64)
})

test('375px 宽度：表格横向滚动后，明细仍完整显示在屏幕内', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await expand(page)
  const frame = table(page).locator('.data-table__frame')
  await frame.locator('[data-slot="table-container"]').first().evaluate((element) => element.scrollTo({ left: 400 }))
  await expect
    .poll(async () => {
      const outer = (await frame.boundingBox())!
      const inner = (await details(page).first().boundingBox())!
      return inner.x >= outer.x - 1 && inner.x + inner.width <= outer.x + outer.width + 1
    })
    .toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})
