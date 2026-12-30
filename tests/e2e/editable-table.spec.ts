import { expect, test, type Locator, type Page } from '@playwright/test'

const cell = (page: Page, column: string, row: number) => page.getByRole('grid', { name: '采购明细' }).getByLabel(`${column}，第 ${row} 行`, { exact: true })
const bodyRows = (page: Page) => page.locator('.editable-table__row')
const status = (page: Page) => page.locator('.editable-table__status')
const cellBox = (control: Locator) => control.locator('xpath=ancestor::td[1]')

/** 直接派发粘贴事件：无头浏览器没有系统剪贴板权限，且各平台行为不同 */
const paste = (control: Locator, text: string) =>
  control.evaluate((element, value) => {
    const data = new DataTransfer()
    data.setData('text/plain', value)
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  }, text)

test.beforeEach(async ({ page }) => {
  await page.goto('/components/business')
  await cell(page, '商品', 1).scrollIntoViewIfNeeded()
  // 点击后能选中说明页面已可交互
  await expect(async () => {
    await cell(page, '商品', 1).click()
    await expect(page.locator('td[data-row="0"][data-column="0"] input[tabindex="0"]')).toBeFocused({ timeout: 500 })
    await page.keyboard.press('ArrowDown')
    await expect(cell(page, '商品', 2)).toBeFocused({ timeout: 500 })
  }).toPass()
})

test('选中后直接输入会替换原内容，回车提交并下移，计算列与合计同步', async ({ page }) => {
  await cell(page, '数量', 1).click()
  await page.keyboard.type('20')
  await page.keyboard.press('Enter')
  await expect(cell(page, '数量', 2)).toBeFocused()
  await expect(cell(page, '数量', 1)).toHaveValue('20')
  await expect(page.locator('td[data-row="0"][data-column="4"]')).toHaveText('25,980.00')
  await expect(page.locator('.editable-table tfoot')).toContainText('31,480.00')
})

test('F2 在原内容上修改；Esc 放弃；编辑时左右键移动光标而不是换格', async ({ page }) => {
  const product = cell(page, '商品', 1)
  await product.click()
  await page.keyboard.press('F2')
  await page.keyboard.type('X')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.type('Y')
  await expect(product).toHaveValue('27 英寸显示器YX')
  await page.keyboard.press('Escape')
  await expect(product).toHaveValue('27 英寸显示器')
  await expect(product).toBeFocused()
  // Esc 之后回到选中状态：方向键换格
  await page.keyboard.press('ArrowRight')
  await expect(cell(page, '分类', 1)).toBeFocused()
})

test('中文输入法：选中状态直接组词即替换，选词用的回车不会换格', async ({ page }) => {
  const product = cell(page, '商品', 1)
  await product.click()
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.imeSetComposition', { text: 'jianpan', selectionStart: 7, selectionEnd: 7 })
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Process', code: 'Enter', windowsVirtualKeyCode: 229 })
  await expect(product).toBeFocused()
  await cdp.send('Input.insertText', { text: '键盘' })
  await expect(product).toHaveValue('键盘')
  await page.keyboard.press('Enter')
  await expect(cell(page, '商品', 2)).toBeFocused()
  await expect(product).toHaveValue('键盘')
})

test('Tab 跳过计算列，行末换行；最后一格离开表格，整表只占一个停靠点', async ({ page }) => {
  await cell(page, '单价', 1).click()
  await page.keyboard.press('Tab')
  await expect(cell(page, '交货日期', 1)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(cell(page, '含税', 1)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(cell(page, '商品', 2)).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(cell(page, '含税', 1)).toBeFocused()
  await page.keyboard.press('Control+End')
  await expect(cell(page, '含税', 3)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: '添加一行' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(cell(page, '含税', 3)).toBeFocused()
})

test('分类与勾选：方向键换格不改值，空格切换勾选', async ({ page }) => {
  const category = cell(page, '分类', 1)
  await category.focus()
  await page.keyboard.press('ArrowDown')
  await expect(cell(page, '分类', 2)).toBeFocused()
  await expect(category).toHaveValue('device')
  await category.selectOption('service')
  await expect(category).toHaveValue('service')
  const taxed = cell(page, '含税', 1)
  await taxed.focus()
  await page.keyboard.press('Space')
  await expect(taxed).not.toBeChecked()
  await page.keyboard.press('Enter')
  await expect(cell(page, '含税', 2)).toBeFocused()
  await expect(taxed).not.toBeChecked()
})

test('日期：可键入多种写法，也可从日历选择，选完焦点回到单元格', async ({ page }) => {
  const delivery = cell(page, '交货日期', 1)
  await delivery.click()
  await page.keyboard.type('2026/4/5')
  await page.keyboard.press('Alt+ArrowDown')
  await expect(delivery).toHaveValue('2026-04-05')
  await page.locator('[data-slot=popover-content]').getByRole('button', { name: /4月20日/ }).click()
  await expect(delivery).toHaveValue('2026-04-20')
  await expect(page.locator('[data-slot=popover-content]')).toHaveCount(0)
  await expect(delivery).toBeFocused()
})

test('从表格软件粘贴：多行多列铺开并自动补行，无法识别的跳过并说明，一次撤销全部还原', async ({ page }) => {
  await cell(page, '商品', 3).click()
  await paste(cell(page, '商品', 3), '键盘\t设备\t5\t199\t\t2026/5/1\t否\r\n鼠标\t不存在\t很多\t89.5\t\t\t是\r\n')
  await expect(bodyRows(page)).toHaveCount(4)
  await expect(cell(page, '商品', 3)).toHaveValue('键盘')
  await expect(cell(page, '单价', 3)).toHaveValue('199.00')
  await expect(cell(page, '交货日期', 3)).toHaveValue('2026-05-01')
  await expect(cell(page, '含税', 3)).not.toBeChecked()
  await expect(cell(page, '商品', 4)).toHaveValue('鼠标')
  await expect(cell(page, '数量', 4)).toHaveValue('1')
  await expect(status(page)).toHaveText('已粘贴 10 个单元格，新增 1 行，2 个无法识别，已跳过')
  await page.keyboard.press('Control+z')
  await expect(bodyRows(page)).toHaveCount(3)
  await expect(cell(page, '商品', 3)).toHaveValue('上门安装')
  await page.keyboard.press('Control+Shift+z')
  await expect(bodyRows(page)).toHaveCount(4)
})

test('复制单元格：数字不带千分位', async ({ page }) => {
  await cell(page, '单价', 1).click()
  await expect(cell(page, '单价', 1)).toHaveValue('1,299.00')
  const copied = await cell(page, '单价', 1).evaluate((element) => {
    const data = new DataTransfer()
    element.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }))
    return data.getData('text/plain')
  })
  expect(copied).toBe('1299')
})

test('无法识别的内容保留并标红，不写入数据；Esc 恢复原值', async ({ page }) => {
  const quantity = cell(page, '数量', 1)
  await quantity.click()
  await page.keyboard.type('abc')
  await cell(page, '商品', 2).click()
  await expect(quantity).toHaveValue('abc')
  await expect(quantity).toHaveAttribute('aria-invalid', 'true')
  await expect(cellBox(quantity)).toContainText('请输入数字')
  // 合计仍按原值计算
  await expect(page.locator('td[data-row="0"][data-column="4"]')).toHaveText('15,588.00')
  await page.getByRole('button', { name: '保存明细' }).click()
  await expect(quantity).toBeFocused()
  await expect(status(page)).toHaveText('还有 1 处需要修正')
  await page.keyboard.press('Escape')
  await expect(quantity).toHaveValue('12')
  await expect(quantity).not.toHaveAttribute('aria-invalid', 'true')
})

test('新增行：保存前不提示必填，保存时定位到第一处；补全后保存成功', async ({ page }) => {
  await cell(page, '商品', 3).click()
  await page.keyboard.press('Control+Enter')
  await expect(cell(page, '商品', 4)).toBeFocused()
  await expect(page.locator('.editable-table__error')).toHaveCount(0)
  await page.getByRole('button', { name: '保存明细' }).click()
  await expect(cell(page, '商品', 4)).toBeFocused()
  await expect(page.locator('.editable-table__error')).toHaveCount(3)
  // 只展开当前单元格的提示，且完整可见（末行不会被滚动容器裁掉）
  await expect(page.locator('.editable-table__error:visible')).toHaveCount(1)
  await expect(page.locator('.editable-table__error:visible')).toBeInViewport({ ratio: 1 })
  await page.keyboard.type('激光打印纸')
  await page.keyboard.press('Tab')
  // 与第 2 行重复，两行都提示
  await expect(page.getByText('商品重复，请合并数量')).toHaveCount(2)
  await cell(page, '商品', 4).click()
  await page.keyboard.type('网线')
  await page.keyboard.press('Tab')
  await cell(page, '分类', 4).selectOption('supply')
  await cell(page, '单价', 4).click()
  await page.keyboard.type('10')
  // 不离开单元格直接保存：最后一格的内容要算上，且提交不能引起按钮移位而丢掉这次点击
  await page.getByRole('button', { name: '保存明细' }).click()
  await expect(page.getByText('已保存 4 行，合计 21,098.00')).toBeVisible()
})

test('删除行：焦点留在表格内，可撤销；删空后可继续添加', async ({ page }) => {
  await page.getByRole('button', { name: '删除第 1 行' }).click()
  await expect(bodyRows(page)).toHaveCount(2)
  await expect(status(page)).toHaveText('已删除第 1 行，可以撤销')
  await expect(page.getByRole('button', { name: '删除第 1 行' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(bodyRows(page)).toHaveCount(1)
  await page.keyboard.press('Enter')
  await expect(bodyRows(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: '添加一行' })).toBeFocused()
  const undo = page.locator('.editable-table').getByRole('button', { name: '撤销' })
  await undo.click()
  await undo.click()
  await undo.click()
  await expect(bodyRows(page)).toHaveCount(3)
  await expect(cell(page, '商品', 1)).toHaveValue('27 英寸显示器')
  await expect(undo).toBeDisabled()
})

test('移动焦点或修改一格时，不重画其他行', async ({ page }) => {
  await cell(page, '数量', 1).click()
  // 给未受影响的行打上标记并监听变化：整表重画时 tabindex、aria 属性会被重新写入，但 memo 命中时完全不会触碰
  await page.evaluate(() => {
    const row = document.querySelectorAll('.editable-table__row')[2]
    const state = window as unknown as { __touched: number }
    state.__touched = 0
    new MutationObserver((records) => (state.__touched += records.length)).observe(row, { subtree: true, childList: true, attributes: true, characterData: true })
  })
  await page.keyboard.type('30')
  await page.keyboard.press('ArrowUp')
  await cell(page, '单价', 1).click()
  await expect(cell(page, '数量', 1)).toHaveValue('30')
  expect(await page.evaluate(() => (window as unknown as { __touched: number }).__touched)).toBe(0)
})
