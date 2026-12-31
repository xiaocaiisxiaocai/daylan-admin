import { expect, test } from '@playwright/test'

const PAGES = [
  '/dashboard',
  '/users',
  '/users/import',
  '/settings',
  '/audit',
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
  '/components/media',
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

test('退出登录：清除会话并回到登录页', async ({ page }) => {
  const hasSession = async () => (await page.context().cookies()).some((cookie) => cookie.name === 'admin_session')
  const token = process.env.ADMIN_TOKEN
  if (token) {
    await page.request.post('/api/auth/session', { data: { token } })
    expect(await hasSession()).toBe(true)
  }
  await page.goto('/users')
  // 列表数据由客户端请求，出现数据说明页面已可交互
  await expect(page.locator('.data-table__row').first()).toBeVisible()
  await page.locator('.nav-user__trigger').click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(page).toHaveURL(/\/login$/)
  expect(await hasSession()).toBe(false)
})

test('退出登录失败时留在原页并提示', async ({ page }) => {
  await page.route('**/api/auth/session', (route) => route.fulfill({ status: 500, body: '' }))
  await page.goto('/users')
  await expect(page.locator('.data-table__row').first()).toBeVisible()
  await page.locator('.nav-user__trigger').click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(page.getByText('退出失败，请重试')).toBeVisible()
  await expect(page).toHaveURL(/\/users$/)
})

// 服务端时区与用户时区不同是常态；至少有一个用例与运行测试的服务器时区不同
for (const [timezoneId, shift] of [
  ['America/Los_Angeles', 1],
  ['Asia/Shanghai', 0],
] as const) {
  test.describe(`时区 ${timezoneId}`, () => {
    test.use({ timezoneId })
    test('日期按用户本地时区显示，且没有 hydration 报错', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto('/components/advanced')
      // 演示数据的时刻都是北京时间 10:00（UTC 02:00），换算到洛杉矶是前一天
      const cell = page.locator('.data-table__row time').first()
      await expect
        .poll(async () => {
          const iso = (await cell.getAttribute('datetime')) ?? ''
          const utc = new Date(iso)
          utc.setUTCDate(utc.getUTCDate() - shift)
          return (await cell.textContent()) === utc.toISOString().slice(0, 10).replaceAll('-', '/')
        })
        .toBe(true)
      await page.waitForTimeout(500)
      expect(errors).toEqual([])
    })
  })
}

test('手机宽度打开页面：服务端返回的内容不会被丢弃重新渲染', async ({ page }) => {
  test.slow()
  await page.setViewportSize({ width: 375, height: 812 })
  await page.addInitScript(() => {
    const seen = new Set<Element>()
    new MutationObserver(() => {
      document.querySelectorAll('.page-header__title').forEach((title) => seen.add(title))
      Object.assign(window, { titleRenders: seen.size })
    }).observe(document, { subtree: true, childList: true })
  })
  // 是否重新渲染取决于内容到达的先后，多打开几次才能稳定发现
  for (let run = 1; run <= 8; run++) {
    await page.goto('/components/business')
    await page.waitForTimeout(500)
    const { renders, titles } = await page.evaluate(() => ({ renders: (window as unknown as { titleRenders: number }).titleRenders, titles: document.querySelectorAll('.page-header__title').length }))
    expect(titles).toBeGreaterThan(0)
    expect(renders, `第 ${run} 次打开`).toBe(titles)
  }
  // 菜单仍按手机方式打开
  await page.locator('[data-slot="sidebar-trigger"]').first().click()
  await expect(page.getByRole('dialog').getByRole('link', { name: '仪表盘' })).toBeVisible()
})

test('拖拽上传：类型不符的文件被拒绝，符合的保留', async ({ page }) => {
  await page.goto('/components/business')
  const zone = page.locator('.file-upload__zone').first()
  await zone.scrollIntoViewIfNeeded()
  const drop = async () => {
    const files = await page.evaluateHandle(() => {
      const data = new DataTransfer()
      data.items.add(new File(['x'], 'virus.exe', { type: 'application/x-msdownload' }))
      data.items.add(new File(['x'], 'photo.png', { type: 'image/png' }))
      return data
    })
    await zone.dispatchEvent('drop', { dataTransfer: files })
  }
  const names = page.locator('.file-upload__name')
  await expect(async () => {
    await drop()
    await expect(names.first()).toBeVisible({ timeout: 1000 })
  }).toPass()
  expect(await names.allTextContents()).not.toContain('virus.exe')
  await expect(names.first()).toHaveText('photo.png')
  await expect(page.getByText(/不支持 virus\.exe 的文件类型/).first()).toBeVisible()
})

// 两地相差 25 小时，任何时刻都不在同一天，因此必有一个与服务器的「今天」不同
for (const timezoneId of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
  test.describe(`「今天」与服务器可能不同：${timezoneId}`, () => {
    test.use({ timezoneId })
    test('依赖今天的组件按用户本地日期显示，且没有 hydration 报错', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(`${page.url()} ${error.message}`))
      const day = new Intl.DateTimeFormat('en', { timeZone: timezoneId, day: 'numeric' }).format(new Date())
      for (const path of ['/dashboard', '/components/form', '/components/charts', '/components/datetime']) {
        await page.goto(path)
        await expect(page.locator('main h1').first(), path).toBeVisible()
        await page.waitForLoadState('networkidle')
      }
      await expect(page.locator('.schedule__day[data-today] .schedule__date')).toHaveText(day)
      expect(errors).toEqual([])
    })
  })
}
