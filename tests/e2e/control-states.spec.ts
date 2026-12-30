import { expect, test, type Page } from '@playwright/test'

/** 示例页 FormControlProps 区块里的每个字段都要满足同一套约定；新增组件加进区块后自动被检查 */
const open = async (page: Page) => {
  await page.goto('/components/form')
  const block = page.locator('.control-states')
  // 两个编辑器滚动到才加载。上方内容晚加载会把它们推出视口，因此每次重试都重新滚动
  for (const name of ['MarkdownEditor', 'RichTextEditor']) {
    const field = block.locator(`[data-control="${name}"]`)
    await expect(async () => {
      await field.scrollIntoViewIfNeeded()
      await expect(field.getByRole('textbox')).toBeVisible({ timeout: 1000 })
    }).toPass({ timeout: 20_000 })
  }
  return block
}

/** 普通 group 不支持 aria-invalid，组合控件用 data-invalid 标记 */
const INVALID = '[aria-invalid="true"], [data-slot="control-group"][data-invalid]'

/** 禁用后仍允许操作的元素：只影响查看，不改变值 */
const VIEW_ONLY = '.transfer__search input, .md-editor__toolbar .segmented input, .rte__content[aria-disabled="true"]'

test('整体禁用：每个输入组件内都没有可操作的元素，恢复后可用', async ({ page }) => {
  const block = await open(page)
  const enabled = (): Promise<Record<string, number>> =>
    block.locator('[data-control]').evaluateAll(
      (fields, viewOnly) =>
        Object.fromEntries(
          fields.map((field) => [
            field.getAttribute('data-control'),
            [...field.querySelectorAll<HTMLElement>('input, select, textarea, button, [role="checkbox"], [contenteditable="true"], [tabindex="0"]')].filter(
              (element) => !element.matches(':disabled, [aria-disabled="true"], [aria-hidden="true"]') && !element.matches(viewOnly),
            ).length,
          ]),
        ),
      VIEW_ONLY,
    )

  const before = await enabled()
  expect(Object.keys(before).length).toBeGreaterThanOrEqual(26)
  for (const [name, count] of Object.entries(before)) expect(count, `${name} 默认可用`).toBeGreaterThan(0)

  const toggle = page.getByRole('switch', { name: '整体禁用' })
  await toggle.click()
  await expect.poll(async () => Object.entries(await enabled()).filter(([, count]) => count > 0)).toEqual([])
  await toggle.click()
  await expect.poll(enabled).toEqual(before)
})

test('外部报错：每个组件都标记为无效，并关联到错误文字', async ({ page }) => {
  const block = await open(page)
  await expect(block.locator(INVALID)).toHaveCount(0)
  await page.getByRole('switch', { name: '标记错误' }).click()
  const missing = () =>
    block.locator('[data-control]').evaluateAll(
      (fields, selector) =>
        fields
          .filter((field) => {
            const error = field.querySelector('[data-slot="field-error"]')?.id
            return !error || ![...field.querySelectorAll(selector)].some((element) => element.getAttribute('aria-describedby')?.split(' ').includes(error))
          })
          .map((field) => field.getAttribute('data-control')),
      INVALID,
    )
  await expect.poll(missing).toEqual([])
})

test('提交失败时焦点进入第一个错误字段，单选组定位到选中项', async ({ page }) => {
  const block = await open(page)
  await block.getByRole('button', { name: '提交并定位错误' }).click()
  await expect(block.locator('[data-control="Segmented"] input:checked')).toBeFocused()
})

test('数字输入到达下限时，只停用减号，输入框不显示为禁用', async ({ page }) => {
  const block = await open(page)
  const field = block.locator('[data-control="NumberInput"]')
  await expect(field.getByRole('button', { name: '减少' })).toHaveAttribute('aria-disabled', 'true')
  await expect(field.locator('[data-slot="input-group"]')).toHaveCSS('opacity', '1')
  await field.getByRole('button', { name: '增加' }).click()
  await expect(field.getByRole('spinbutton')).toHaveValue('2')
  // 点到下限后焦点仍留在减号上，不会丢到页面开头
  const decrease = field.getByRole('button', { name: '减少' })
  await decrease.click()
  await expect(field.getByRole('spinbutton')).toHaveValue('1')
  await expect(decrease).toBeFocused()
})

test('富文本禁用后不能输入，恢复后可以', async ({ page }) => {
  const block = await open(page)
  const editor = block.locator('[data-control="RichTextEditor"] .rte__content')
  const toggle = page.getByRole('switch', { name: '整体禁用' })
  await toggle.click()
  await expect(editor).toHaveAttribute('contenteditable', 'false')
  // 禁用后仍可聚焦，键盘用户才能滚动阅读长文
  await editor.focus()
  await expect(editor).toBeFocused()
  await page.keyboard.type('xyz')
  await expect(editor).toHaveText('Rich text')
  await toggle.click()
  await expect(editor).toHaveAttribute('contenteditable', 'true')
  await editor.click()
  await page.keyboard.press('End')
  await page.keyboard.type('!')
  await expect(editor).toHaveText('Rich text!')
})
