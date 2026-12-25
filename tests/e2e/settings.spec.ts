import { expect, test, type Page } from '@playwright/test'

const name = (page: Page) => page.getByRole('textbox', { name: '工作区名称' })
const tab = (page: Page, label: string) => page.getByRole('tab', { name: label })
const save = (page: Page) => page.getByRole('button', { name: '保存', exact: true })

/** 切换标签页成功，说明 hydration 已完成 */
async function openTab(page: Page, label: string) {
  await expect(async () => {
    await tab(page, label).click()
    await expect(tab(page, label)).toHaveAttribute('aria-selected', 'true', { timeout: 500 })
  }).toPass()
}

test('切换标签页不丢失已填内容；重置恢复到已保存的值', async ({ page }) => {
  await page.goto('/settings')
  const original = await name(page).inputValue()
  await openTab(page, '安全')
  await expect(page).toHaveURL(/tab=security$/)
  await page.getByLabel('IP 白名单').fill('10.0.0.1')
  await openTab(page, '常规')
  await expect(page).toHaveURL(/\/settings$/)
  await name(page).fill('临时名称')
  await openTab(page, '通知')
  await openTab(page, '常规')
  await expect(name(page)).toHaveValue('临时名称')
  await expect(page.getByText('有未保存的更改')).toBeVisible()
  await openTab(page, '安全')
  await expect(page.getByLabel('IP 白名单')).toHaveValue('10.0.0.1')

  await page.getByRole('button', { name: '重置', exact: true }).click()
  await expect(page.getByLabel('IP 白名单')).toHaveValue('')
  await openTab(page, '常规')
  await expect(name(page)).toHaveValue(original)
  await expect(page.getByText('有未保存的更改')).toHaveCount(0)
})

test('链接可以直达标签页；已在设置页时点「通知偏好」也会切换', async ({ page }) => {
  await page.goto('/settings?tab=security')
  await expect(tab(page, '安全')).toHaveAttribute('aria-selected', 'true')
  await openTab(page, '常规')
  await page.locator('.nav-user__trigger').click()
  await page.getByRole('menuitem', { name: '通知偏好' }).click()
  await expect(tab(page, '通知')).toHaveAttribute('aria-selected', 'true')
  await page.goto('/settings?tab=unknown')
  await expect(tab(page, '常规')).toHaveAttribute('aria-selected', 'true')
})

test('保存后离开再返回、刷新页面都能看到新值', async ({ page }) => {
  const before = await (await page.request.get('/api/settings')).json()
  try {
    await page.goto('/settings?tab=notifications')
    const digest = page.getByRole('switch', { name: '每周摘要' })
    await expect(async () => {
      await digest.click()
      await expect(page.getByText('有未保存的更改')).toBeVisible({ timeout: 500 })
    }).toPass()
    const checked = String(!before.notifyDigest)
    await expect(digest).toHaveAttribute('aria-checked', checked)
    await openTab(page, '常规')
    await name(page).fill('新的工作区')
    await save(page).click()
    await expect(page.getByText('设置已保存')).toBeVisible()
    await expect(page.getByText('有未保存的更改')).toHaveCount(0)

    await page.getByRole('link', { name: '用户', exact: false }).first().click()
    await expect(page).toHaveURL(/\/users/)
    await page.goBack()
    await expect(name(page)).toHaveValue('新的工作区')
    await page.goto('/settings?tab=notifications')
    await expect(digest).toHaveAttribute('aria-checked', checked)
  } finally {
    await page.request.put('/api/settings', { data: before })
  }
})

test('其他标签页有错误时：切换过去、聚焦并提示，不发请求', async ({ page }) => {
  let puts = 0
  page.on('request', (request) => (puts += request.method() === 'PUT' ? 1 : 0))
  await page.goto('/settings')
  await openTab(page, '安全')
  await page.getByLabel('会话超时（分钟）').fill('')
  await openTab(page, '通知')
  await save(page).click()
  await expect(tab(page, '安全')).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByLabel('会话超时（分钟）')).toBeFocused()
  await expect(page.getByText('请输入 5 到 1440 之间的整数')).toBeVisible()
  expect(puts).toBe(0)
})

test('保存失败时保留内容并显示中文原因', async ({ page }) => {
  await page.route('**/api/settings', (route) => route.fulfill({ status: 500, json: { message: 'Internal error' } }))
  await page.goto('/settings')
  await openTab(page, '通知')
  await openTab(page, '常规')
  await name(page).fill('不会丢')
  await save(page).click()
  await expect(page.getByText('服务器出错了，请稍后重试。')).toBeVisible()
  await expect(name(page)).toHaveValue('不会丢')
})

test('接口拒绝无效设置', async ({ request }) => {
  const res = await request.put('/api/settings', { data: { name: '' } })
  expect(res.status()).toBe(422)
})
