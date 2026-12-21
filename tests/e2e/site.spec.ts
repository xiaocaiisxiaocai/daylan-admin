import { expect, test } from '@playwright/test'

const PAGES = [
  '/dashboard',
  '/users',
  '/settings',
  '/design-system',
  '/components',
  '/components/basic',
  '/components/form',
  '/components/data',
  '/components/feedback',
  '/components/overlay',
  '/components/navigation',
  '/components/business',
  '/components/datetime',
  '/components/charts',
  '/components/editors',
  '/components/advanced',
  '/components/effects',
]

test('安全响应头', async ({ request }) => {
  const res = await request.get('/dashboard')
  const headers = res.headers()
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(headers['x-frame-options']).toBe('SAMEORIGIN')
  expect(headers['permissions-policy']).toContain('camera=()')
  expect(headers['strict-transport-security']).toContain('max-age=')
})

test('不存在的地址返回 404 页面', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: /404/ })).toBeVisible()
  await page.getByRole('link', { name: '返回仪表盘' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
})

test('所有页面都能打开且没有控制台错误', async ({ page }) => {
  test.setTimeout(180_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`${page.url()} ${error.message}`))
  for (const path of PAGES) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)
    await expect(page.locator('main h1').first(), path).toBeVisible()
  }
  expect(errors).toEqual([])
})

for (const width of [375, 768, 1280]) {
  test(`${width}px 宽度下没有页面级横向滚动`, async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width, height: 800 })
    for (const path of PAGES) {
      await page.goto(path)
      await expect(page.locator('main h1').first(), path).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `${path} @${width}`).toBeLessThanOrEqual(0)
    }
  })
}

test('短文字不折行：按钮、标签、表头、徽标在 375px 下都是单行', async ({ page }) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 375, height: 800 })
  const offenders: string[] = []
  for (const path of PAGES) {
    await page.goto(path)
    await expect(page.locator('main h1').first()).toBeVisible()
    const found = await page.evaluate(() => {
      const selector = 'button, label, th, [role=tab], [role=menuitem], [data-slot=badge], [data-slot=card-title], h1, h2, h3'
      const allowParagraph = 'p, [data-slot=card-description], [data-slot=field-description], .text-wrap-allowed'
      const result: string[] = []
      for (const element of document.querySelectorAll(selector)) {
        if (!element.checkVisibility() || element.closest('.sr-only')) continue
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
        let node: Node | null
        while ((node = walker.nextNode())) {
          const parent = node.parentElement
          if (!node.textContent?.trim() || !parent || parent.closest('.sr-only')) continue
          const paragraph = parent.closest(allowParagraph)
          if (paragraph && element.contains(paragraph) && paragraph !== element) continue
          const range = document.createRange()
          range.selectNodeContents(node)
          const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)))
          if (tops.size > 1) {
            result.push(node.textContent.trim().slice(0, 24))
            break
          }
        }
      }
      return result
    })
    for (const text of found) offenders.push(`${path}: ${text}`)
  }
  expect(offenders).toEqual([])
})
