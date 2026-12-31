import { expect, test, type Page } from '@playwright/test'

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
const png = (name: string, buffer = PNG) => ({ name, mimeType: 'image/png', buffer })

async function open(page: Page) {
  await page.goto('/components/business')
  const queue = page.locator('.demo', { has: page.locator('.upload-queue') })
  await queue.scrollIntoViewIfNeeded()
  return {
    queue,
    item: (name: string) => queue.locator('.upload-queue__item', { hasText: name }),
    summary: queue.locator('.upload-queue__summary'),
    slow: queue.getByRole('switch', { name: '模拟慢速网络' }),
    offline: queue.getByRole('switch', { name: '模拟断网' }),
    /** 水合完成前选择文件不会触发 onChange，重试到文件出现为止 */
    pick: (...files: ReturnType<typeof png>[]) =>
      expect(async () => {
        await queue.locator('input[type="file"]').setInputFiles(files)
        await expect(queue.locator('.upload-queue__item', { hasText: files[0].name })).toBeVisible({ timeout: 1000 })
      }).toPass(),
  }
}

test('排队上传：同时最多两个，显示进度，全部完成', async ({ page }) => {
  const { item, summary, pick } = await open(page)
  await pick(png('一.png'), png('二.png'), png('三.png'))
  await expect(item('一.png').getByRole('progressbar', { name: '一.png 的上传进度' })).toBeVisible()
  await expect(item('三.png')).toContainText('等待上传')
  await expect(item('三.png')).toHaveAttribute('data-status', 'uploading', { timeout: 15_000 })
  await expect(summary).toHaveText('已上传 3 / 3', { timeout: 15_000 })
  await expect(item('一.png')).toContainText('已上传')
})

test('取消后焦点留在原按钮，可以重新上传，也可以移除', async ({ page }) => {
  const { queue, item, pick, slow } = await open(page)
  await pick(png('a.png'), png('b.png'))
  await item('a.png').getByRole('button', { name: '取消上传 a.png' }).press('Enter')
  await expect(item('a.png')).toContainText('已取消')
  await expect(item('a.png').getByRole('button', { name: '移除 a.png' })).toBeFocused()
  await slow.click()
  await item('a.png').getByRole('button', { name: '重新上传 a.png' }).press('Enter')
  await expect(item('a.png')).toHaveAttribute('data-status', 'done')
  await expect(item('a.png').getByRole('button', { name: '移除 a.png' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(item('a.png')).toHaveCount(0)
  await expect(queue.locator('.upload-queue__item').getByRole('button').last()).toBeFocused()
})

test('断网失败后可以全部重试；内容与扩展名不符时不提供重试', async ({ page }) => {
  const { queue, item, summary, pick, slow, offline } = await open(page)
  await pick(png('占位.png'))
  await slow.click()
  await offline.click()
  await pick(png('a.png'), png('b.png'))
  await expect(item('a.png')).toContainText('网络连接失败')
  await expect(item('b.png')).toContainText('网络连接失败')
  await offline.click()
  await queue.getByRole('button', { name: '重试失败的文件' }).click()
  await expect(item('a.png')).toHaveAttribute('data-status', 'done')
  await expect(item('b.png')).toHaveAttribute('data-status', 'done')

  await pick(png('假的.png', Buffer.from('not an image')))
  await expect(item('假的.png')).toContainText('文件内容与支持的类型不符')
  await expect(item('假的.png').getByRole('button', { name: /重新上传/ })).toHaveCount(0)
  await expect(summary).toContainText('1 个失败')
})

test('重复、空文件和超出数量的文件不加入，并说明原因', async ({ page }) => {
  const { queue, item, pick, slow } = await open(page)
  await pick(png('占位.png'))
  await slow.click()
  const drop = (names: string[], content: string) =>
    queue.locator('.file-upload__zone').evaluate(
      (zone, { names, content }) => {
        const dataTransfer = new DataTransfer()
        for (const name of names) dataTransfer.items.add(new File([content], name, { type: 'image/png', lastModified: 1 }))
        zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }))
      },
      { names, content },
    )
  await drop(['空.png'], '')
  await expect(page.getByText('空.png 是空文件，已忽略')).toBeVisible()
  await drop(['1.png'], 'x')
  await expect(item('1.png')).toBeVisible()
  await drop(['1.png'], 'x')
  await expect(page.getByText('1 个文件已在列表中，已忽略')).toBeVisible()
  await drop(['2.png', '3.png', '4.png', '5.png', '6.png', '7.png', '8.png', '9.png'], 'x')
  await expect(page.getByText('最多 8 个文件，有 2 个没有加入')).toBeVisible()
  await expect(queue.locator('.upload-queue__item')).toHaveCount(8)
})

test('上传中离开页面会先询问，离开后请求被取消', async ({ page }) => {
  const { item, pick } = await open(page)
  let uploads = 0
  page.on('request', (request) => void (request.url().endsWith('/api/demo/upload') && uploads++))
  await pick(png('a.png'))
  await page.getByRole('link', { name: '仪表盘' }).first().click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toBeVisible()
  await expect(item('a.png')).toHaveAttribute('data-status', 'uploading')
  await dialog.getByRole('button').last().click()
  await expect(page).toHaveURL(/\/dashboard/)
  // 模拟的慢速阶段共 3 秒，之后才会真正发请求
  await page.waitForTimeout(3500)
  expect(uploads).toBe(0)
})

test('375px 宽度：长文件名截断，页面不横向滚动', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const { queue, item, pick } = await open(page)
  const name = `${'很长的文件名'.repeat(12)}.png`
  await pick(png(name, Buffer.from('not an image')))
  await expect(item(name)).toContainText('文件内容与支持的类型不符', { timeout: 15_000 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  const box = await item(name).boundingBox()
  const parent = await queue.boundingBox()
  expect(box!.x + box!.width).toBeLessThanOrEqual(parent!.x + parent!.width)
})

test('接口拒绝超过 10 MB 的文件', async ({ request }) => {
  const response = await request.post('/api/demo/upload', { data: Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024)]), headers: { 'Content-Type': 'image/png' } })
  expect(response.status()).toBe(413)
  const exact = await request.post('/api/demo/upload', { data: Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024 - PNG.length)]), headers: { 'Content-Type': 'image/png' } })
  expect(exact.status()).toBe(201)
})
