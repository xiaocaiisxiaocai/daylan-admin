import { expect, test, type Page } from '@playwright/test'

async function open(page: Page) {
  await page.goto('/components/business')
  const root = page.locator('.demo', { has: page.locator('.step-form') })
  await root.scrollIntoViewIfNeeded()
  const form = root.locator('.step-form')
  const button = (name: string) => form.getByRole('button', { name, exact: true })
  const title = form.locator('.step-form__title')
  return {
    root,
    form,
    button,
    title,
    name: form.getByLabel('姓名'),
    email: form.getByLabel('邮箱'),
    /** 水合完成前填写不会生效，重试到进入下一步为止 */
    fillBasic: (email = 'zhou@example.com') =>
      expect(async () => {
        await form.getByLabel('姓名').fill('周雨')
        await form.getByLabel('邮箱').fill(email)
        await button('下一步').click()
        await expect(title).toContainText('岗位安排', { timeout: 1000 })
      }).toPass(),
    fillJob: async () => {
      await form.getByLabel('部门').click()
      await page.getByRole('option', { name: '设计' }).click()
      await form.getByLabel('入职日期').click()
      await page.locator('.date-picker__content button[data-day]', { hasText: /^15$/ }).click()
      await button('下一步').click()
      await expect(title).toContainText('核对提交')
    },
  }
}

test('每一步单独校验：有错误时留在本步并聚焦，修正后才能继续', async ({ page }) => {
  const { form, button, title, name, email } = await open(page)
  await expect(async () => {
    await button('下一步').click()
    await expect(name).toBeFocused({ timeout: 1000 })
  }).toPass()
  await expect(title).toContainText('第 1 步，共 3 步')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(form.locator('[data-slot="field-error"]')).toHaveCount(2)
  await name.fill('周雨')
  await expect(name).not.toHaveAttribute('aria-invalid', 'true')
  await email.fill('zhou@example.com')
  // 回车等同于「下一步」，不会直接提交
  await email.press('Enter')
  await expect(title).toContainText('第 2 步，共 3 步')
  await expect(title).toBeFocused()
  // 刚进入的步骤不显示错误
  await expect(form.locator('[data-slot="field-error"]')).toHaveCount(0)
})

test('返回时内容保留；可以点步骤条或核对页的编辑按钮回去；提交后可以再填一份', async ({ page }) => {
  const { form, button, title, name, email, fillBasic, fillJob } = await open(page)
  await fillBasic()
  await button('上一步').click()
  await expect(title).toBeFocused()
  await expect(name).toHaveValue('周雨')
  await button('下一步').click()
  await fillJob()
  await expect(form.locator('.description-list')).toContainText('设计')
  await form.locator('.steps').getByRole('button', { name: /基本信息/ }).click()
  await expect(email).toHaveValue('zhou@example.com')
  await button('下一步').click()
  await expect(form.getByLabel('部门')).toContainText('设计')
  await button('下一步').click()
  await button('编辑 岗位安排').click()
  await expect(title).toContainText('岗位安排')
  await button('下一步').click()

  await button('创建员工档案').click()
  await expect(form.getByRole('checkbox')).toBeFocused()
  await form.getByRole('checkbox').click()
  await button('创建员工档案').click()
  await expect(form.getByRole('heading', { name: '已创建 周雨 的员工档案' })).toBeVisible()
  await expect(form.locator('.step-form__done')).toBeFocused()
  await expect(form.locator('.steps [data-state="complete"]')).toHaveCount(3)
  // 已提交，离开不再询问
  await page.locator('[data-slot="sidebar"]').getByRole('link', { name: '仪表盘' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
})

test('服务端拒绝时回到对应的步骤；断网时内容保留，可以直接重试', async ({ page }) => {
  const { root, form, button, title, email, fillBasic, fillJob } = await open(page)
  await fillBasic('taken@example.com')
  await fillJob()
  await form.getByRole('checkbox').click()
  await button('创建员工档案').click()
  await expect(title).toContainText('第 1 步，共 3 步')
  await expect(email).toBeFocused()
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await email.fill('zhou@example.com')
  await expect(email).not.toHaveAttribute('aria-invalid', 'true')
  await button('下一步').click()
  await button('下一步').click()

  const offline = root.getByRole('switch', { name: '模拟断网' })
  await offline.click()
  await button('创建员工档案').click()
  await expect(page.getByText('网络连接失败')).toBeVisible()
  await expect(button('创建员工档案')).toBeFocused()
  await offline.click()
  await button('创建员工档案').click()
  await expect(form.locator('.step-form__done')).toBeVisible()
  await expect(page.getByText('网络连接失败')).toHaveCount(0)
})

test('双击「下一步」只前进一步，不会连带提交', async ({ page }) => {
  const { button, title, form, fillBasic, fillJob } = await open(page)
  await fillBasic()
  await fillJob()
  await form.getByRole('checkbox').click()
  await button('上一步').click()
  await button('下一步').dblclick()
  await expect(title).toContainText('第 3 步，共 3 步')
  await page.waitForTimeout(800)
  await expect(title).toContainText('第 3 步，共 3 步')
})

test('填写到一半离开会询问；375px 宽度没有横向滚动', async ({ page }) => {
  const { fillBasic, fillJob, form } = await open(page)
  await fillBasic()
  await page.locator('[data-slot="sidebar"]').getByRole('link', { name: '仪表盘' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: '继续编辑' }).click()
  await page.setViewportSize({ width: 375, height: 812 })
  await fillJob()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  expect(await form.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0)
})
