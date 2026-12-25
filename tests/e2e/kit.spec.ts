import { expect, test, type Page } from '@playwright/test'

/** 示例用 MountWhenVisible 懒挂载：先滚动到对应示例 */
const demo = async (page: Page, title: string) => {
  const block = page.locator('section.demo', { has: page.getByRole('heading', { level: 2, name: title, exact: true }) })
  await block.scrollIntoViewIfNeeded()
  return block
}

test.describe('表单增强', () => {
  test.beforeEach(({ page }) => page.goto('/components/form').then(() => undefined))

  test('提及输入：键盘选人后提交的是 id，删掉名字的一部分则取消提及', async ({ page }) => {
    const block = await demo(page, 'MentionInput')
    const field = block.getByRole('combobox')
    await field.click()
    await field.pressSequentially('请 @zyt')
    await expect(block.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('请 @周雨桐 ')
    await expect(block.locator('.mention-text__token')).toHaveText('@周雨桐')
    await expect(block.getByText('["zhou"]')).toBeVisible()
    // 光标在末尾空格之后，退两格会破坏名字
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Backspace')
    await expect(block.locator('.mention-text__token')).toHaveCount(0)
  })

  test('提及输入：鼠标点选有效，Esc 只关闭列表', async ({ page }) => {
    const block = await demo(page, 'MentionInput')
    const field = block.getByRole('combobox')
    await field.click()
    await field.pressSequentially('@')
    await page.keyboard.press('Escape')
    await expect(block.getByRole('listbox')).toHaveCount(0)
    await field.pressSequentially('陈')
    await block.getByRole('option', { name: /陈墨/ }).click()
    await expect(field).toHaveValue('@陈墨 ')
    await expect(field).toBeFocused()
  })

  test('Cron：表达式与可视化双向同步，错误指出具体字段', async ({ page }) => {
    const block = await demo(page, 'CronEditor')
    const input = block.getByLabel('Cron 表达式')
    await expect(block.getByLabel('执行周期')).toHaveValue('weekly')
    await expect(block.locator('time')).toHaveCount(5)
    await block.getByLabel('执行周期').selectOption('monthly')
    await expect(input).toHaveValue('30 9 1 * *')
    await input.fill('0 25 * * *')
    await expect(block.locator('.cron__error')).toContainText('小时')
    await input.fill('0 0 30 2 *')
    await expect(block.locator('.cron__error')).toContainText('永远不会触发')
  })
})

test.describe('编辑与规划', () => {
  test('Markdown：加粗可撤销，预览不执行 HTML', async ({ page }) => {
    await page.goto('/components/editors')
    const block = await demo(page, 'MarkdownEditor')
    const field = block.getByRole('textbox')
    await field.fill('hello <img src=x onerror=alert(1)> [x](javascript:alert(1))')
    const preview = block.locator('.md-view')
    await expect(preview).toContainText('<img src=x')
    await expect(preview.locator('img')).toHaveCount(0)
    await expect(preview.locator('a[href^="javascript"]')).toHaveCount(0)

    await field.fill('hello')
    await field.selectText()
    await page.keyboard.press('Control+b')
    await expect(field).toHaveValue('**hello**')
    await page.keyboard.press('Control+z')
    await expect(field).toHaveValue('hello')

    await field.fill('- one')
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('- one\n- ')
  })

  test('甘特图：键盘与拖拽都能改期，Esc 放弃拖拽', async ({ page }) => {
    await page.goto('/components/editors')
    const block = await demo(page, 'GanttChart')
    const bar = block.getByRole('button', { name: /^接口开发/ })
    const before = await bar.getAttribute('aria-label')
    await bar.focus()
    await page.keyboard.press('Shift+ArrowRight')
    await expect(bar).toHaveAttribute('aria-label', /共 9 天/)
    await page.keyboard.press('Shift+ArrowLeft')
    await expect(bar).toHaveAttribute('aria-label', before ?? '')

    const box = (await bar.boundingBox())!
    const [x, y] = [box.x + 40, box.y + box.height / 2]
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 72, y, { steps: 4 })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(bar).toHaveAttribute('aria-label', before ?? '')

    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 72, y, { steps: 4 })
    await page.mouse.up()
    await expect(bar).not.toHaveAttribute('aria-label', before ?? '')
  })

  test('仪表盘布局：拖拽交换位置，键盘移动与缩放，重置还原', async ({ page }) => {
    await page.goto('/components/advanced')
    const block = await demo(page, 'DashboardGrid')
    await expect(block.locator('.dash-grid__handle')).toHaveCount(0)
    // 服务端渲染的按钮在 hydration 完成前就能点到，那次点击没有效果，所以点到进入编辑状态为止
    // 机器慢时点击可能过一会儿才生效，重试前先看是否已进入编辑状态，否则会一直等一个已经改名的按钮
    const done = block.getByRole('button', { name: '完成编辑' })
    await expect(async () => {
      if (!(await done.isVisible())) await block.getByRole('button', { name: '编辑布局' }).click({ timeout: 1000 })
      await expect(done).toBeVisible({ timeout: 1000 })
    }).toPass()
    const card = block.getByRole('region', { name: '订单渠道' })
    const start = (await card.boundingBox())!
    const handle = block.getByRole('button', { name: /^移动「订单渠道」/ })
    await handle.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(handle).toBeFocused()
    await expect.poll(async () => (await card.boundingBox())!.x).toBeLessThan(start.x)

    await block.getByRole('button', { name: '重置' }).click()
    await expect.poll(async () => (await card.boundingBox())!.x).toBe(start.x)

    const grip = (await handle.boundingBox())!
    await page.mouse.move(grip.x + 10, grip.y + 10)
    await page.mouse.down()
    await page.mouse.move(grip.x - 500, grip.y + 10, { steps: 8 })
    await expect(card).toHaveAttribute('data-dragging', 'true')
    await page.mouse.up()
    await expect.poll(async () => (await card.boundingBox())!.x).toBeLessThan(start.x - 200)
  })
})

test('仪表盘布局：手机上变为单列，图表仍有高度', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/components/advanced')
  const block = await demo(page, 'DashboardGrid')
  const chart = block.locator('.chart').first()
  await expect.poll(async () => (await chart.locator('svg.recharts-surface').first().boundingBox())?.height ?? 0).toBeGreaterThan(120)
  const [first, second] = [await block.getByRole('region', { name: '营收走势' }).boundingBox(), await block.getByRole('region', { name: '订单渠道' }).boundingBox()]
  expect(second!.y).toBeGreaterThan(first!.y + first!.height - 1)
})

test.describe('媒体与文件', () => {
  test.beforeEach(({ page }) => page.goto('/components/media').then(() => undefined))

  test('图片裁剪：缩放、旋转后导出方形图片', async ({ page }) => {
    const block = await demo(page, 'ImageCropper')
    const zoom = block.getByRole('slider', { name: '缩放' })
    await expect(zoom).toBeEnabled()
    await zoom.fill('2')
    await block.getByRole('button', { name: '向右旋转 90 度' }).click()
    await block.getByRole('button', { name: '裁剪', exact: true }).click()
    // 原图高 896px，放大 2 倍后裁剪区域为 448px：导出按原始像素，不放大
    const result = block.getByRole('img', { name: '裁剪结果' })
    await expect(result).toBeVisible()
    await expect.poll(() => result.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBe(448)
    expect(await result.evaluate((node: HTMLImageElement) => node.naturalHeight)).toBe(448)
  })

  test('签名板：手写、撤销、导出；也可以输入姓名', async ({ page }) => {
    const block = await demo(page, 'SignaturePad')
    const exportButton = block.getByRole('button', { name: '生成图片' })
    await expect(exportButton).toBeDisabled()
    const box = (await block.locator('.signature__canvas').boundingBox())!
    await page.mouse.move(box.x + 40, box.y + 60)
    await page.mouse.down()
    await page.mouse.move(box.x + 160, box.y + 100, { steps: 8 })
    await page.mouse.up()
    await expect(block.getByRole('img', { name: /已写 1 笔/ })).toBeVisible()
    await exportButton.click()
    await expect(block.getByRole('img', { name: '签名图片' })).toBeVisible()
    await block.getByRole('button', { name: '撤销' }).click()
    await expect(exportButton).toBeDisabled()

    await block.getByText('输入姓名').click()
    await block.getByRole('textbox', { name: '签名' }).fill('陈墨')
    await expect(exportButton).toBeEnabled()
  })

  test('播放器：控件与媒体状态同步，方向键快进', async ({ page }) => {
    const block = await demo(page, 'AudioPlayer')
    const audio = block.locator('audio')
    await expect(block.getByRole('slider', { name: '播放进度' })).toBeEnabled()
    await block.getByRole('region').focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => audio.evaluate((node: HTMLAudioElement) => node.currentTime)).toBe(5)
    await expect(block.locator('.player__time')).toHaveText('00:05 / 00:10')
    await page.keyboard.press('m')
    await expect(block.getByRole('button', { name: '取消静音' })).toBeVisible()
    await block.getByLabel('播放速度').selectOption('1.5')
    expect(await audio.evaluate((node: HTMLAudioElement) => node.playbackRate)).toBe(1.5)
  })

  test('PDF：翻页、跳页越界修正，文字可被读屏器读取', async ({ page }) => {
    const block = await demo(page, 'PdfViewer')
    const pageInput = block.getByRole('textbox', { name: '页码' })
    await expect(block.locator('.pdf .sr-only')).toContainText('Sample document', { timeout: 15_000 })
    await block.getByRole('button', { name: '下一页' }).click()
    await expect(block.locator('.pdf .sr-only')).toContainText('Page two')
    await pageInput.fill('99')
    await page.keyboard.press('Enter')
    await expect(pageInput).toHaveValue('3')
    const width = await block.locator('canvas').evaluate((node) => node.clientWidth)
    await block.getByRole('button', { name: '放大' }).click()
    await expect.poll(() => block.locator('canvas').evaluate((node) => node.clientWidth)).toBeGreaterThan(width)
  })
})
