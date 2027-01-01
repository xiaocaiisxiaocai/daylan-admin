import { expect, test as base, type Page } from '@playwright/test'

export { expect }
export type { Locator, Page, Route } from '@playwright/test'

/**
 * 等到页面上的控件都由 React 接管（hydration）。
 * goto 只等资源加载完；在接管之前派发的点击、粘贴没有组件接收，会直接丢失，慢机器上测试就会偶发失败。
 * React 接管节点时会写入 __reactProps$ 开头的属性，没有公开的接口可以查询。
 */
async function hydrated(page: Page) {
  const pending = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('button, input, select, textarea')]
        .filter((element) => !Object.keys(element).some((key) => key.startsWith('__reactProps$')))
        .map((element) => element.outerHTML.slice(0, 120)),
    )
  await expect.poll(pending, { message: '这些控件一直没有被 React 接管', timeout: 15_000 }).toEqual([])
}

/** 与 Playwright 的 test 相同，只是 page.goto 和 page.reload 会等到页面可以操作才返回 */
export const test = base.extend({
  page: async ({ page }, run) => {
    const goto = page.goto.bind(page)
    const reload = page.reload.bind(page)
    page.goto = async (...args) => {
      const response = await goto(...args)
      await hydrated(page)
      return response
    }
    page.reload = async (...args) => {
      const response = await reload(...args)
      await hydrated(page)
      return response
    }
    await run(page)
  },
})
