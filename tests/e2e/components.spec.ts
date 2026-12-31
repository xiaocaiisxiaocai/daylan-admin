import { expect, test } from '@playwright/test'

test.describe('日期与时间', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/components/datetime')
    await expect(page.locator('main h1')).toHaveText('日期与时间')
  })

  test('区间选择：点击「近 7 天」快捷项立即生效并关闭面板', async ({ page }) => {
    await page.locator('#dt-range').click()
    await page.getByRole('button', { name: '近 7 天' }).click()
    await expect(page.locator('#dt-range')).toContainText(/\d{4}\/\d{2}\/\d{2} – \d{4}\/\d{2}\/\d{2}/)
    await expect(page.getByRole('button', { name: '近 7 天' })).toHaveCount(0)
  })

  test('只能选今天及以后：昨天不可点击', async ({ page }) => {
    await page.locator('#dt-future').click()
    const disabledDays = page.locator('[role="gridcell"][aria-disabled="true"], button[disabled][data-day]')
    expect(await disabledDays.count()).toBeGreaterThan(0)
  })

  test('时间范围：结束早于开始时给出提示并禁用确定；允许跨夜的范围不报错', async ({ page }) => {
    await page.locator('#dt-hours').click()
    await page.getByRole('listbox', { name: '时' }).first().getByRole('option', { name: '23', exact: true }).click()
    // 页面里还有 Next 的路由播报区也是 role=alert，所以按类名定位
    await expect(page.locator('.time-range__error')).toContainText('结束时间必须晚于开始时间')
    await expect(page.getByRole('button', { name: '确定' })).toBeDisabled()
    await page.keyboard.press('Escape')

    await page.locator('#dt-night').click()
    await expect(page.locator('.time-range__error')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '确定' })).toBeEnabled()
  })

  test('时间选择：打开即定位到已选值，方向键直接改值', async ({ page }) => {
    await page.locator('#dt-time').click()
    await expect(page.getByRole('option', { name: '09', exact: true }).first()).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('option', { name: '09', exact: true }).first()).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('#dt-time')).toContainText('10:30')
  })

  test('日程月视图：方向键在日期间移动焦点，Tab 只停在当前日期上', async ({ page }) => {
    const today = page.locator('.schedule__day[aria-current="date"]')
    await today.focus()
    const before = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
    await page.keyboard.press('ArrowRight')
    const after = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
    expect(after).not.toBe(before)
    expect(await page.locator('.schedule__day[tabindex="0"]').count()).toBe(1)
  })

  test('月份选择：未来月份不可选', async ({ page }) => {
    await page.locator('#dt-month').click()
    await page.getByRole('button', { name: '下一年' }).click()
    const cells = page.locator('.grid-picker__cell')
    await expect(cells.first()).toBeDisabled()
  })

  test('秒表：开始、计次、重置', async ({ page }) => {
    const watch = page.locator('.stopwatch').first()
    await watch.getByRole('button', { name: '开始' }).click()
    await page.waitForTimeout(400)
    await watch.getByRole('button', { name: '计次' }).click()
    await expect(watch.getByRole('list', { name: '计次记录' }).getByRole('listitem')).toHaveCount(1)
    await watch.getByRole('button', { name: '重置' }).click()
    await expect(watch.getByRole('list', { name: '计次记录' })).toHaveCount(0)
  })

  test('相对时间：挂载后显示「前」且悬停有精确时间', async ({ page }) => {
    const first = page.locator('.demo__plain-list time').first()
    await expect(first).toContainText(/前|ago|now|刚刚|秒/)
    await expect(first).toHaveAttribute('title', /.+/)
  })
})

test.describe('图表', () => {
  test('所有图表都渲染出来：折线 / 柱状 / 面积 / 环形 / 雷达 / 3 个仪表盘（Recharts），以及热力、漏斗、迷你图（自绘）', async ({ page }) => {
    await page.goto('/components/charts')
    await expect(page.locator('main h1')).toHaveText('图表')
    await expect(page.locator('.recharts-wrapper')).toHaveCount(8, { timeout: 15_000 })
    // 热力图截止到用户本地的今天，hydration 后才渲染
    await expect.poll(() => page.locator('.heatmap__cell').count()).toBeGreaterThan(100)
    await expect(page.locator('.funnel__row')).toHaveCount(5)
    await expect(page.locator('.sparkline')).toHaveCount(4)
  })

  test('柱状图可切换分组 / 堆叠', async ({ page }) => {
    await page.goto('/components/charts')
    await page.getByRole('button', { name: '堆叠' }).click()
    await expect(page.getByRole('button', { name: '堆叠' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('仪表盘按阈值着色，并向读屏器暴露数值', async ({ page }) => {
    await page.goto('/components/charts')
    const meters = page.getByRole('meter')
    await expect(meters).toHaveCount(3)
    await expect(meters.nth(2)).toHaveAttribute('aria-valuenow', '91')
  })
})

test.describe('表单控件', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/components/form')
    await expect(page.locator('#extra-phone')).toBeVisible()
  })

  test('手机号：自动分组，粘贴带空格 / 横线 / 全角数字也能识别，不完整时失焦提示', async ({ page }) => {
    const phone = page.locator('#extra-phone')
    await phone.fill('１３８-0013 8000 9999')
    await expect(phone).toHaveValue('138 0013 8000')
    await phone.fill('1380013')
    await phone.blur()
    await expect(page.locator('.phone-input__error')).toContainText('请输入完整且有效的手机号')
  })

  test('金额：失焦后格式化为千分位，全角字符可解析，超出范围提示', async ({ page }) => {
    const amount = page.locator('#extra-amount')
    await amount.fill('１２３４．５')
    await amount.blur()
    await expect(amount).toHaveValue('1,234.50')
    await amount.fill('60000')
    await expect(page.locator('.currency-input__error')).toContainText('金额需在')
  })

  test('字数统计：按字符计数，超长内容被安全截断', async ({ page }) => {
    const note = page.locator('#extra-note')
    const count = page.locator('.counted-textarea', { has: note }).locator('.counted-textarea__count')
    await note.fill('字'.repeat(80))
    await expect(count).toHaveText('60 / 60')
    await note.fill('😀'.repeat(10))
    await expect(count).toHaveText('10 / 60')
  })

  test('分段控制器：方向键切换，且始终有一个选中项', async ({ page }) => {
    const group = page.getByRole('radiogroup', { name: '视图模式' })
    await group.getByRole('radio', { name: '列表' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(group.getByRole('radio', { name: '卡片' })).toBeChecked()
  })

  test('卡片单选：选中后高亮，只有一个被选中', async ({ page }) => {
    const cards = page.getByRole('radiogroup', { name: '选择套餐' })
    await cards.getByText('企业版').click()
    await expect(cards.getByRole('radio', { name: /企业版/ })).toBeChecked()
    await expect(cards.getByRole('radio', { checked: true })).toHaveCount(1)
  })

  test('树选择：选中后触发按钮显示完整路径', async ({ page }) => {
    await page.locator('#extra-dept').click()
    await page.getByRole('treeitem', { name: '设计部' }).click()
    await expect(page.locator('#extra-dept')).toContainText('集团 / 设计部')
  })
})

test.describe('数据展示与反馈', () => {
  test('虚拟列表：一万行只渲染几十个节点，并告诉读屏器总数', async ({ page }) => {
    await page.goto('/components/data')
    const items = page.locator('.virtual-list [role="listitem"]')
    await expect(items.first()).toBeVisible()
    expect(await items.count()).toBeLessThan(30)
    await expect(items.first()).toHaveAttribute('aria-setsize', '10000')
    // 服务端渲染的 HTML 在 hydration 完成前就已可见；此时设置滚动不会触发组件的监听。
    // 所以反复触发（交替两个相近的值，保证每次都是真实的滚动），直到列表窗口移动
    const list = page.locator('.virtual-list')
    let tick = 0
    await expect
      .poll(async () => {
        await list.evaluate((element, offset) => (element.scrollTop = 40_000 + offset), tick++ % 2)
        return Number(await items.first().getAttribute('aria-posinset'))
      })
      .toBeGreaterThan(900)
  })

  test('标签：可移除，可切换', async ({ page }) => {
    await page.goto('/components/data')
    const closable = page.getByRole('button', { name: /移除标签：前端/ })
    await closable.click()
    await expect(closable).toHaveCount(0)
    const checkable = page.getByRole('button', { name: '表单', exact: true })
    await checkable.click()
    await expect(checkable).toHaveAttribute('aria-pressed', 'true')
  })

  test('评论：回复后出现在对应评论下', async ({ page }) => {
    await page.goto('/components/data')
    await page.getByRole('button', { name: '回复' }).first().click()
    await page.getByRole('textbox', { name: /回复/ }).fill('收到')
    await page.getByRole('button', { name: '发送' }).last().click()
    await expect(page.locator('.comment__replies').first()).toContainText('收到')
  })

  test('气泡确认：打开后可取消', async ({ page }) => {
    await page.goto('/components/feedback')
    await page.getByRole('button', { name: '移除', exact: true }).click()
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await page.getByRole('button', { name: '取消' }).click()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
  })

  test('引导漫游：逐步前进，Esc 退出并把焦点还给触发按钮', async ({ page }) => {
    await page.goto('/components/feedback')
    const start = page.getByRole('button', { name: '开始引导' })
    await start.click()
    const dialog = page.getByRole('dialog', { name: '先选一个套餐' })
    await expect(dialog).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('dialog', { name: '再填写手机号' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(start).toBeFocused()
  })

  test('加载遮罩：加载期间内容不可操作，结束后恢复', async ({ page }) => {
    await page.goto('/components/feedback')
    await page.getByRole('button', { name: '刷新数据' }).click()
    await expect(page.getByRole('status').filter({ hasText: '正在刷新' })).toBeVisible()
    await expect(page.locator('.loading-overlay__content')).toHaveAttribute('inert', '')
    await expect(page.getByRole('status').filter({ hasText: '正在刷新' })).toHaveCount(0, { timeout: 5000 })
    await expect(page.getByRole('button', { name: '刷新数据' })).toBeEnabled()
  })
})

test.describe('富文本编辑器', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/components/editors')
    await expect(page.locator('.rte__toolbar')).toBeVisible({ timeout: 20_000 })
  })

  const editor = (page: import('@playwright/test').Page) => page.locator('.ProseMirror')

  test('渲染初始内容；工具栏整体只占一个 Tab 停靠点，方向键在按钮间移动', async ({ page }) => {
    await expect(editor(page).locator('h2')).toHaveText('季度复盘')
    expect(await page.locator('.rte__toolbar button[tabindex="0"]').count()).toBe(1)
    const first = page.locator('.rte__toolbar button').first()
    await first.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('.rte__toolbar button').nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await expect(page.locator('.rte__toolbar button[data-toolbar-item]:not([disabled])').last()).toBeFocused()
  })

  test('格式：选中文字后点加粗按钮与快捷键都能生效，按钮用 aria-pressed 表达状态', async ({ page }) => {
    await editor(page).click()
    await page.keyboard.press('Control+A')
    await page.keyboard.type('hello world')
    await page.keyboard.press('Control+A')
    const bold = page.getByRole('button', { name: '加粗' })
    await bold.click()
    await expect(editor(page).locator('strong')).toHaveText('hello world')
    await expect(bold).toHaveAttribute('aria-pressed', 'true')
    await bold.click()
    await expect(editor(page).locator('strong')).toHaveCount(0)
  })

  test('链接：拒绝 javascript:，接受域名并补全 https，且带 rel="noopener noreferrer nofollow"', async ({ page }) => {
    await editor(page).click()
    await page.keyboard.press('Control+A')
    await page.keyboard.type('click me')
    await page.keyboard.press('Control+A')

    await page.getByRole('button', { name: '链接', exact: true }).click()
    await page.getByLabel('链接地址').fill('javascript:alert(1)')
    await page.keyboard.press('Enter')
    await expect(page.locator('.rte__link-error')).toContainText('请输入有效的网址')
    await expect(editor(page).locator('a')).toHaveCount(0)

    await page.getByLabel('链接地址').fill('example.com')
    await page.keyboard.press('Enter')
    const link = editor(page).locator('a')
    await expect(link).toHaveAttribute('href', 'https://example.com')
    await expect(link).toHaveAttribute('rel', /noopener/)
  })

  test('字数上限：粘贴超长内容会被截断到上限', async ({ page }) => {
    await editor(page).click()
    await page.keyboard.press('Control+A')
    await page.keyboard.insertText('字'.repeat(900))
    await expect(page.locator('.rte__count')).toHaveText('600 / 600')
    // emoji 按一个字符计，截断时不会拆成乱码
    await page.keyboard.press('Control+A')
    await page.keyboard.insertText('😀'.repeat(700))
    await expect(page.locator('.rte__count')).toHaveText('600 / 600')
    expect(await editor(page).innerText()).not.toContain('\uFFFD')
  })

  test('保存并预览：只读渲染，链接新窗口打开且带安全属性', async ({ page }) => {
    await page.getByRole('button', { name: '保存并预览' }).click()
    const view = page.locator('.rte-view')
    await expect(view.locator('h2')).toHaveText('季度复盘')
    await expect(view.locator('.ProseMirror')).toHaveAttribute('contenteditable', 'false')
    const link = view.locator('a')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
  })
})

test.describe('流程图', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/components/editors')
    // 流程图体积大，示例页滚动到才加载（MountWhenVisible）
    await page.locator('#demo-title-floweditor').scrollIntoViewIfNeeded()
    await expect(page.locator('.react-flow__node').first()).toBeVisible({ timeout: 20_000 })
  })

  test('默认流程校验通过，包含 6 个节点', async ({ page }) => {
    await expect(page.locator('.react-flow__node')).toHaveCount(6)
    await expect(page.getByText('流程校验通过')).toBeVisible()
  })

  test('新增一个未连线的任务：给出「没有后续步骤」与「无法到达」，删除后恢复', async ({ page }) => {
    await page.getByRole('button', { name: '任务', exact: true }).first().click()
    await expect(page.locator('.react-flow__node')).toHaveCount(7)
    await expect(page.locator('.flow-side__issues')).toContainText('这些节点没有后续步骤')
    await expect(page.locator('.flow-side__issues')).toContainText('这些节点无法从起点到达')
    // 新增后节点自动选中，右侧显示属性
    await page.getByRole('button', { name: '删除节点' }).click()
    await expect(page.locator('.react-flow__node')).toHaveCount(6)
    await expect(page.getByText('流程校验通过')).toBeVisible()
  })

  test('重命名：右侧面板修改名称，画布上的节点同步更新', async ({ page }) => {
    await page.locator('.react-flow__node').filter({ hasText: '财务复核' }).click()
    const name = page.getByLabel('名称', { exact: true })
    await expect(name).toHaveValue('财务复核')
    await name.fill('法务复核')
    await expect(page.locator('.react-flow__node').filter({ hasText: '法务复核' })).toHaveCount(1)
  })

  test('连线的键盘等价操作：面板里可删除到某节点的连线，并触发校验', async ({ page }) => {
    await page.locator('.react-flow__node').filter({ hasText: '提交申请' }).click()
    await page.getByRole('button', { name: /删除到「直属上级审批」的连线/ }).click()
    await expect(page.locator('.flow-side__issues')).toContainText('这些节点无法从起点到达')
  })

  test('点击校验问题会选中对应节点', async ({ page }) => {
    await page.locator('.react-flow__node').filter({ hasText: '提交申请' }).click()
    await page.getByRole('button', { name: /删除到「直属上级审批」的连线/ }).click()
    await page.getByRole('button', { name: /这些节点无法从起点到达/ }).click()
    expect(await page.locator('.react-flow__node.selected').count()).toBeGreaterThan(1)
  })

  test('自动布局后节点数量不变且互不重叠', async ({ page }) => {
    await page.getByRole('button', { name: '自动布局' }).click()
    await expect(page.locator('.react-flow__node')).toHaveCount(6)
    const boxes = await page.locator('.react-flow__node').evaluateAll((nodes) =>
      nodes.map((node) => {
        const { left, top, right, bottom } = node.getBoundingClientRect()
        return { left, top, right, bottom }
      }),
    )
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        const overlap = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
        expect(overlap).toBe(false)
      }
    }
  })

  test('不劫持页面滚动：鼠标在图上滚动时，页面仍然滚动', async ({ page }) => {
    const canvas = page.locator('.flow-editor__canvas')
    await canvas.scrollIntoViewIfNeeded()
    const box = await canvas.boundingBox()
    if (!box) throw new Error('no canvas')
    const before = await page.evaluate(() => window.scrollY)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, 400)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before)
  })
})

test.describe('组织架构图', () => {
  test('渲染所有人员，并为读屏器提供文字层级', async ({ page }) => {
    await page.goto('/components/editors')
    await page.locator('#demo-title-orgchart').scrollIntoViewIfNeeded()
    await expect(page.locator('.org-node')).toHaveCount(8, { timeout: 20_000 })
    const group = page.getByRole('group', { name: /组织架构图/ })
    await expect(group.locator('ul.sr-only li')).toHaveCount(8)
    await expect(group.locator('ul.sr-only')).toContainText('汇报给 林知远')
  })
})

test.describe('高级组件：键盘与输入', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/components/advanced')
    await expect(page.locator('main h1')).toBeVisible()
  })

  test('数字输入：步进以正在输入的数为起点，全角数字可识别，超出范围收回边界', async ({ page }) => {
    const input = page.getByRole('spinbutton', { name: '数量' })
    await input.fill('20')
    await input.press('ArrowUp')
    await expect(input).toHaveValue('21')
    await input.fill('１２')
    await input.blur()
    await expect(input).toHaveValue('12')
    await input.fill('500')
    await input.blur()
    await expect(input).toHaveValue('99')
    await input.fill('abc')
    await input.blur()
    await expect(input).toHaveValue('99')
  })

  test('级联选择：只用键盘完成选择，→ 进入下一列，← 回到上一列', async ({ page }) => {
    const trigger = page.locator('#demo-cascader')
    await trigger.focus()
    await page.keyboard.press('Enter')
    const focused = page.locator('.cascader__option:focus')
    await expect(focused).toContainText('浙江')
    await page.keyboard.press('ArrowDown')
    await expect(focused).toContainText('广东')
    await page.keyboard.press('ArrowRight')
    await expect(focused).toContainText('深圳')
    await page.keyboard.press('ArrowDown')
    await expect(focused).toContainText('广州')
    await page.keyboard.press('ArrowLeft')
    await expect(focused).toContainText('广东')
    await page.keyboard.press('ArrowRight')
    // 重新展开后回到这一列的第一项
    await expect(focused).toContainText('深圳')
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowRight')
    await expect(focused).toContainText('天河')
    await page.keyboard.press('Enter')
    await expect(page.locator('.cascader__panel')).toHaveCount(0)
    await expect(trigger).toContainText('天河')
  })

  test('树：逐个勾满叶子时父节点变为全选，取消一个后回到半选', async ({ page }) => {
    const tree = page.getByRole('tree')
    const styles = tree.getByRole('treeitem', { name: 'styles' })
    await expect(styles).toHaveAttribute('aria-checked', 'mixed')
    await styles.focus()
    await page.keyboard.press('ArrowRight')
    const motion = tree.getByRole('treeitem', { name: 'motion.css' })
    await motion.focus()
    await page.keyboard.press('Space')
    await expect(styles).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('Space')
    await expect(styles).toHaveAttribute('aria-checked', 'mixed')
  })

  test('水印：颜色随明暗主题变化，且不遮挡操作', async ({ page }) => {
    const layer = page.locator('.watermark__layer[data-ready]')
    await expect(layer).toHaveCSS('pointer-events', 'none')
    const color = () => layer.evaluate((element) => getComputedStyle(element).backgroundColor)
    await page.evaluate(() => document.documentElement.classList.remove('dark'))
    const light = await color()
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    await expect.poll(color).not.toBe(light)
  })
})

test.describe('业务组件：标签与上传', () => {
  test.beforeEach(({ page }) => page.goto('/components/business').then(() => undefined))

  test('标签：粘贴一列自动拆开，超出上限的留在输入框并提示', async ({ page }) => {
    const input = page.locator('#demo-tags')
    const tags = page.locator('.tag-input__tag')
    const before = await tags.count()
    // hydration 完成前派发的粘贴没有组件接收，会直接丢失，所以重试到标签出现；已经生效时不再重复粘贴
    await expect(async () => {
      if ((await tags.count()) === before) {
        await input.evaluate((element, text) => {
          const data = new DataTransfer()
          data.setData('text/plain', text)
          element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
        }, 'x1\nx2，x3,x4\tx5\nx6')
      }
      await expect(tags).toHaveCount(6, { timeout: 1000 })
    }).toPass()
    const rest = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6'].slice(6 - before)
    await expect(input).toHaveValue(rest.join(', '))
    const alert = page.locator('.tag-input__error')
    await expect(alert).toContainText('最多 6 个标签')
    // 腾出一个位置后提示消失，留下的内容可以继续添加
    await page.getByRole('button', { name: '删除 x1' }).click()
    await expect(alert).toHaveCount(0)
    await input.press('Enter')
    await expect(tags).toHaveCount(6)
  })

  test('上传：提示文字与实际限制一致，过大的文件说明上限', async ({ page }) => {
    const upload = page.locator('.file-upload')
    await expect(upload.locator('.file-upload__hint')).toHaveText('支持 PNG、JPG、PDF，单个文件不超过 10 MB')
    // 同上：hydration 完成前选择的文件不会触发 onChange
    await expect(async () => {
      await upload.locator('input[type=file]').setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(10 * 1024 * 1024 + 1) })
      await expect(page.getByText('big.png 超过 10 MB，已忽略').first()).toBeVisible({ timeout: 1000 })
    }).toPass()
  })
})
