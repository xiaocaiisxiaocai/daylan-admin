import { readFile } from 'node:fs/promises'

import { expect, test, type Page } from '@playwright/test'

const unique = () => `imp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
const upload = (page: Page, content: string | Buffer, name = 'users.csv') =>
  page.locator('.file-upload input[type="file"]').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content as string) })
const cell = (page: Page, column: string, row: number) => page.getByLabel(`${column}，第 ${row} 行`)
const rows = (page: Page) => page.locator('.editable-table__row')
const step = (page: Page, name: string) => page.getByRole('region', { name, exact: true })

async function find(page: Page, q: string) {
  const response = await page.request.get(`/api/users?q=${q}`)
  return ((await response.json()) as { items: { id: string; name: string; email: string; role: string; status: string; department: string }[] }).items
}
async function cleanUp(page: Page, q: string) {
  const ids = (await find(page, q)).map((user) => user.id)
  if (ids.length) await page.request.delete('/api/users', { data: { ids } })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/users/import')
  await expect(step(page, '上传文件')).toBeVisible()
})

test('从用户列表进入，自动对应列名，导入后能在列表里看到', async ({ page }) => {
  await page.goto('/users')
  await page.getByRole('link', { name: '导入' }).click()
  await expect(page.getByRole('heading', { name: '导入用户' })).toBeVisible()

  const id = unique()
  await upload(page, `Full Name,E-mail,部门,权限,工号\n导入甲,${id}-a@example.com,研发,编辑,001\n导入乙,${id}-b@example.com,design,,002\n`)
  await expect(step(page, '对应列')).toBeFocused()
  await expect(page.getByLabel('姓名')).toHaveValue('0')
  await expect(page.getByLabel('角色')).toHaveValue('3')
  await expect(page.getByText('不会导入的列：工号')).toBeVisible()
  await expect(page.getByText('全部填为「待激活」')).toBeVisible()

  await page.getByRole('button', { name: '下一步' }).click()
  await expect(page.getByText('共 2 行，全部可以导入')).toBeVisible()
  await page.getByRole('button', { name: '导入 2 行' }).click()
  await expect(page.getByRole('heading', { name: '已导入 2 行' })).toBeVisible()

  const created = await find(page, id)
  expect(created.map(({ name, role, status, department }) => [name, role, status, department]).sort()).toEqual(
    [
      ['导入甲', 'editor', 'invited', 'engineering'],
      ['导入乙', 'viewer', 'invited', 'design'],
    ].sort(),
  )
  // 已经导入完，离开时不应再询问
  await page.getByRole('link', { name: '查看用户列表' }).click()
  await expect(page).toHaveURL(/\/users$/)
  await expect(page.locator('.data-table__row').first()).toContainText('导入甲')
  await cleanUp(page, id)
})

test('逐行标出问题，可以就地修正，也可以跳过并下载', async ({ page }) => {
  const id = unique()
  const taken = (await find(page, ''))[0].email
  await upload(
    page,
    [
      '姓名,邮箱,部门,角色',
      `正常,${id}-ok@example.com,产品,访客`,
      `,${id}-noname@example.com,产品,访客`,
      `重复,${id}-OK@example.com,产品,访客`,
      `未知角色,${id}-role@example.com,产品,老板`,
      `占用,${taken},产品,访客`,
    ].join('\r\n'),
  )
  await page.getByRole('button', { name: '下一步' }).click()
  await expect(page.getByText('共 5 行，其中 4 行有问题')).toBeVisible()
  await expect(rows(page)).toHaveCount(4)
  await expect(cell(page, '姓名', 1)).toHaveAccessibleDescription('请填写此项')
  await expect(cell(page, '邮箱', 2)).toHaveAccessibleDescription('与第 2 行重复')
  await expect(cell(page, '角色', 3)).toHaveAccessibleDescription('无法识别「老板」，请重新选择')
  await expect(cell(page, '邮箱', 4)).toHaveAccessibleDescription('该邮箱已被使用')

  // 没有选择跳过时不能导入
  const submit = page.getByRole('button', { name: /^导入 \d+ 行$/ })
  await expect(submit).toBeDisabled()

  // 改好的行仍留在原处，方便核对
  await cell(page, '姓名', 1).fill('补上姓名')
  await cell(page, '姓名', 1).press('Enter')
  await cell(page, '角色', 3).selectOption('editor')
  await expect(page.getByText('共 5 行，其中 2 行有问题')).toBeVisible()
  await expect(rows(page)).toHaveCount(4)

  await page.getByRole('checkbox', { name: '跳过有问题的 2 行，只导入其余的' }).click()
  await page.getByRole('button', { name: '导入 3 行' }).click()
  await expect(page.getByRole('heading', { name: '已导入 3 行' })).toBeVisible()
  expect(await find(page, id)).toHaveLength(3)

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '下载未导入的行' }).click()
  const text = await readFile(await (await download).path(), 'utf8')
  expect(text).toContain('未导入的原因')
  expect(text).toContain('邮箱: 与第 2 行重复')
  expect(text).toContain(`${taken}`)
  await cleanUp(page, id)
})

test('导入时才发现的问题：一条都不写入，标出对应的行', async ({ page }) => {
  const id = unique()
  await upload(page, `姓名,邮箱,部门\n甲,${id}-a@example.com,产品\n乙,${id}-b@example.com,产品`)
  await page.getByRole('button', { name: '下一步' }).click()
  await expect(page.getByText('共 2 行，全部可以导入')).toBeVisible()
  // 检查之后，别人先用掉了其中一个邮箱
  await page.request.post('/api/users', { data: { name: '抢先', email: `${id}-b@example.com`, role: 'viewer', status: 'active', department: 'product' } })
  await page.getByRole('button', { name: '导入 2 行' }).click()

  await expect(page.getByText('有 1 行没有通过检查，这次没有导入任何数据')).toBeVisible()
  await expect(rows(page)).toHaveCount(1)
  await expect(cell(page, '邮箱', 1)).toHaveAccessibleDescription('该邮箱已被使用')
  expect(await find(page, id)).toHaveLength(1)
  // 焦点没有丢到页面开头
  await expect(step(page, '检查数据')).toBeFocused()
  await cleanUp(page, id)
})

test('文件有问题时说明原因，可以重新选择', async ({ page }) => {
  const message = page.locator('.import-wizard [data-slot="field-error"]')
  await upload(page, Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00]))
  await expect(message).toContainText('这不是 CSV 文件')
  await upload(page, '姓名,邮箱\n甲,a@example.com,多余')
  await expect(message).toContainText('第 2 行')
  await upload(page, '姓名,邮箱\n甲,"a@example.com')
  await expect(message).toContainText('引号没有闭合')
  await upload(page, `姓名\n${'甲\n'.repeat(501)}`)
  await expect(message).toContainText('一次最多导入 500 行')
  await upload(page, '姓名,邮箱,部门\n甲,a@example.com,产品')
  await expect(step(page, '对应列')).toBeVisible()
})

test('中文版 Excel 保存的 GBK 文件不会乱码；缺少必填列时不能继续', async ({ page }) => {
  // 姓名,x\n王小明,y
  await upload(page, Buffer.from([0xd0, 0xd5, 0xc3, 0xfb, 0x2c, 0x78, 0x0a, 0xcd, 0xf5, 0xd0, 0xa1, 0xc3, 0xf7, 0x2c, 0x79]))
  await expect(page.getByRole('cell', { name: '王小明' })).toBeVisible()
  await expect(page.getByText('请为必填字段选择对应的列：邮箱、部门')).toBeVisible()
  await expect(page.getByRole('button', { name: '下一步' })).toBeDisabled()

  await page.getByLabel('邮箱').selectOption('1')
  await expect(page.getByText('请为必填字段选择对应的列：部门')).toBeVisible()
  // 一列只能用一次，改给别的字段后原来的自动清空
  await page.getByLabel('部门').selectOption('1')
  await expect(page.getByLabel('邮箱')).toHaveValue('')
})

test('改过的内容不会悄悄丢失：返回上一步保留，换文件或离开前询问', async ({ page }) => {
  await upload(page, '姓名,邮箱,部门\n甲,first@example.com,产品')
  await page.getByRole('button', { name: '下一步' }).click()
  await cell(page, '姓名', 1).fill('改过的名字')
  await cell(page, '姓名', 1).press('Enter')

  await page.getByRole('button', { name: '上一步' }).click()
  await page.getByRole('button', { name: '下一步' }).click()
  await expect(cell(page, '姓名', 1)).toHaveValue('改过的名字')

  const dialog = page.getByRole('alertdialog')
  await page.getByRole('link', { name: '返回用户列表' }).click()
  await dialog.getByRole('button', { name: '继续编辑' }).click()
  await expect(cell(page, '姓名', 1)).toHaveValue('改过的名字')

  await page.getByRole('button', { name: '上一步' }).click()
  await page.getByRole('button', { name: '重新选择文件' }).click()
  await dialog.getByRole('button', { name: '放弃更改' }).click()
  await expect(step(page, '上传文件')).toBeVisible()
})

test('行数多时分页显示，修改在翻页后保留', async ({ page }) => {
  const id = unique()
  await upload(page, `姓名,邮箱,部门\n${Array.from({ length: 120 }, (_, index) => `用户${index + 1},${id}-${index}@example.com,产品`).join('\n')}`)
  await page.getByRole('button', { name: '下一步' }).click()
  await expect(rows(page)).toHaveCount(50)
  await cell(page, '姓名', 1).fill('第一位')
  await cell(page, '姓名', 1).press('Enter')
  await page.getByRole('button', { name: '下一页' }).click()
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(rows(page)).toHaveCount(20)
  await expect(cell(page, '姓名', 1)).toHaveValue('用户101')
  await page.getByRole('button', { name: '上一页' }).click()
  await page.getByRole('button', { name: '上一页' }).click()
  await expect(cell(page, '姓名', 1)).toHaveValue('第一位')
})

test('手机宽度下每一步都没有页面级横向滚动，短文字不折行', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const check = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    const wrapped = await page.locator('.import-wizard').evaluate((root) =>
      [...root.querySelectorAll<HTMLElement>('button, th, .segmented__item')]
        .filter((element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          const tops = [...range.getClientRects()].filter((rect) => rect.width > 1 && rect.height > 1).map((rect) => rect.bottom)
          return element.offsetHeight > 0 && Math.max(...tops) - Math.min(...tops) > 14
        })
        .map((element) => element.textContent),
    )
    expect(wrapped).toEqual([])
  }
  await check()
  await upload(page, '姓名,邮箱,部门\n,bad,产品\n乙,ok@example.com,产品')
  await expect(step(page, '对应列')).toBeVisible()
  await check()
  await page.getByRole('button', { name: '下一步' }).click()
  await expect(rows(page)).toHaveCount(1)
  await check()
})
