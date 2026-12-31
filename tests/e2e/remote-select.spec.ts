import { expect, test, type Page, type Route } from '@playwright/test'

const person = (name: string) => ({ id: name, name, email: `${name}@example.com` })

/** 用可控的响应代替真实接口；reply 返回 null 表示该次请求失败 */
async function mockUsers(page: Page, reply: (q: string, pageNo: number) => { names: string[]; total?: number; delay?: number } | null) {
  const calls: string[] = []
  await page.route('**/api/users*', async (route: Route) => {
    const params = new URL(route.request().url()).searchParams
    const q = params.get('q') ?? ''
    const pageNo = Number(params.get('page') ?? 1)
    calls.push(`${q}#${pageNo}`)
    const result = reply(q, pageNo)
    if (!result) return route.fulfill({ status: 500, json: { message: 'boom' } })
    if (result.delay) await new Promise((resolve) => setTimeout(resolve, result.delay))
    // 页面已关闭或请求已取消时忽略
    await route.fulfill({ json: { items: result.names.map(person), total: result.total ?? result.names.length } }).catch(() => undefined)
  })
  return calls
}

const setup = async (page: Page) => {
  await page.goto('/components/form')
  const owner = page.locator('#extra-owner')
  await owner.scrollIntoViewIfNeeded()
  // 页面上还有原生下拉框，选项必须限定在弹层里查找
  const popup = page.locator('[data-slot="combobox-content"]')
  return { owner, members: page.locator('#extra-members'), options: popup.getByRole('option'), popup }
}

test('真实接口：搜索后回车选中，可以清除', async ({ page }) => {
  const { owner, options } = await setup(page)
  await owner.click()
  await expect(options.first()).toBeVisible()
  await owner.pressSequentially('周雨')
  await expect(options).toHaveCount(1)
  await owner.press('Enter')
  await expect(owner).toHaveValue('周雨桐')
  await expect(options).toHaveCount(0)
  // 重新打开时展示完整列表，不能拿选中的名字去搜索
  await owner.click()
  await expect.poll(() => options.count()).toBeGreaterThan(1)
  await page.keyboard.press('Escape')
  const field = page.locator('.remote-select', { has: owner })
  await field.getByRole('button', { name: '清除' }).click()
  await expect(owner).toHaveValue('')
})

test('连续输入只请求最后的关键字；先发后到的旧结果不会盖住新结果', async ({ page }) => {
  const calls = await mockUsers(page, (q) => (q === 'slow' ? { names: ['旧结果'], delay: 1500 } : { names: [q ? `${q}结果` : '默认'] }))
  // 用模拟时钟控制两次按键的间隔：机器繁忙时真实间隔可能超过防抖时间，会误报
  await page.clock.install()
  const { owner, options } = await setup(page)
  await owner.click()
  await expect(options).toHaveText([/默认/])
  await page.clock.pauseAt(new Date(Date.now() + 3_600_000))
  for (const key of 'slow') {
    await owner.press(key)
    await page.clock.runFor(30)
  }
  await page.clock.resume()
  await expect.poll(() => calls).toContain('slow#1')
  expect(calls.filter((call) => /^(s|sl|slo)#/.test(call))).toEqual([])
  await owner.fill('fast')
  await expect(options).toHaveText([/fast结果/])
  await page.waitForTimeout(1600)
  await expect(options).toHaveText([/fast结果/])
})

test('搜索途中按回车不会选中旧结果，也不会关闭弹层', async ({ page }) => {
  await mockUsers(page, (q) => ({ names: [q ? '张三' : '默认'], delay: q ? 800 : 0 }))
  const { owner, options } = await setup(page)
  await owner.click()
  await expect(options).toHaveText([/默认/])
  await owner.fill('张')
  await owner.press('Enter')
  await expect(owner).toHaveValue('张')
  await expect(options).toHaveText([/张三/])
  await owner.press('Enter')
  await expect(owner).toHaveValue('张三')
})

test('滚动加载下一页；后续页失败时保留已加载内容，可重试', async ({ page }) => {
  let broken = true
  const names = (from: number) => Array.from({ length: 20 }, (_, index) => `成员${from + index}`)
  await mockUsers(page, (_q, pageNo) => (pageNo === 2 && broken ? null : { names: names((pageNo - 1) * 20), total: 60 }))
  const { owner, options, popup } = await setup(page)
  await owner.click()
  await expect(options).toHaveCount(20)
  await options.last().scrollIntoViewIfNeeded()
  await expect(popup.getByRole('button', { name: '重试' })).toBeVisible()
  await expect(options).toHaveCount(20)
  broken = false
  await popup.getByRole('button', { name: '重试' }).click()
  await expect(options).toHaveCount(40)
  // 键盘移到最后一项同样会加载
  await owner.focus()
  await owner.press('ArrowUp')
  await expect(options).toHaveCount(60)
  await expect(popup.getByText('共 60 项')).toBeVisible()
})

test('首次加载失败：说明原因，按回车重试；没有结果时明确提示', async ({ page }) => {
  let broken = true
  await mockUsers(page, (q) => (broken ? null : { names: q ? [] : ['张三'] }))
  const { owner, options, popup } = await setup(page)
  await owner.click()
  await expect(popup.getByRole('button', { name: '重试' })).toBeVisible()
  broken = false
  await owner.press('Enter')
  await expect(options).toHaveText([/张三/])
  await owner.fill('zzz')
  await expect(popup.getByText('没有匹配的结果')).toBeVisible()
  await expect(options).toHaveCount(0)
})

test('多选：换关键字后保留已选；Esc 不清空；退格与按钮可移除', async ({ page }) => {
  await mockUsers(page, (q) => ({ names: q ? [q] : ['甲', '乙'] }))
  const { members, options } = await setup(page)
  const chips = page.locator('.remote-select--multiple', { has: members }).locator('[data-slot="combobox-chip"]')
  await members.click()
  await options.filter({ hasText: '甲' }).click()
  await members.pressSequentially('丙')
  await expect(options).toHaveText([/丙/])
  await members.press('Enter')
  await expect(chips).toHaveText(['甲', '丙'])
  await page.keyboard.press('Escape')
  await expect(options).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(chips).toHaveText(['甲', '丙'])
  await members.press('Backspace')
  await expect(chips).toHaveText(['甲'])
  await page.getByRole('button', { name: '移除 甲' }).click()
  await expect(chips).toHaveCount(0)
})

test('单选：弹层关闭后按 Esc 不会清空已选的值', async ({ page }) => {
  await mockUsers(page, () => ({ names: ['张三'] }))
  const { owner, options } = await setup(page)
  await owner.click()
  await options.first().click()
  await expect(owner).toHaveValue('张三')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(owner).toHaveValue('张三')
})
