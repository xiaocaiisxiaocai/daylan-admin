import { describe, expect, it } from 'vitest'

import { decodeCsv, detectSeparator, parseCsvTable } from '@/lib/import/csv'
import {
  addRejected,
  autoMap,
  buildRows,
  findDuplicates,
  findIssues,
  mergeRows,
  toRecord,
  unmappedRequired,
  type ImportField,
} from '@/lib/import/rows'
import { toDelimited } from '@/lib/table/clipboard'

const utf8 = (text: string) => new TextEncoder().encode(text)
const parse = (text: string, max = 100) => parseCsvTable(text, max)
const table = (text: string) => {
  const result = parse(text)
  if (!result.ok) throw new Error(result.error.code)
  return result.table
}

describe('解码', () => {
  it('UTF-8，去掉 BOM', () => {
    expect(decodeCsv(utf8('\uFEFF姓名'))).toBe('姓名')
  })
  it('中文版 Excel 默认保存的 GBK', () => {
    const bytes = [0xd0, 0xd5, 0xc3, 0xfb, 0x2c, 0xcd, 0xf5, 0xd0, 0xa1, 0xc3, 0xf7]
    expect(decodeCsv(new Uint8Array(bytes))).toBe('姓名,王小明')
  })
  it('Excel 的「Unicode 文本」是 UTF-16', () => {
    expect(decodeCsv(new Uint8Array([0xff, 0xfe, 0x61, 0x00, 0x09, 0x00, 0x62, 0x00]))).toBe('a\tb')
  })
  it('改了扩展名的 xlsx 和其他二进制内容不当作文本', () => {
    expect(decodeCsv(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14]))).toBeNull()
    expect(decodeCsv(new Uint8Array([0x61, 0x00, 0x62]))).toBeNull()
  })
})

describe('分列', () => {
  it('识别分隔符时忽略引号里的内容，只看第一行', () => {
    expect(detectSeparator('a,b')).toBe(',')
    expect(detectSeparator('"x,y,z";b;c\n1,2,3,4,5')).toBe(';')
    expect(detectSeparator('a\tb')).toBe('\t')
    expect(detectSeparator('只有一列')).toBe(',')
  })
  it('引号内可以有逗号、换行和双写引号；行号按原文件计算', () => {
    expect(table('name,note\r\n甲,"a, ""b""\r\nc"\r\n乙,x\r\n').rows).toEqual([
      { line: 2, cells: ['甲', 'a, "b"\r\nc'] },
      { line: 4, cells: ['乙', 'x'] },
    ])
  })
  it('跳过空行但不影响行号，短行补空，去掉多余的空列', () => {
    expect(table('a,b,,\n\n1\n,,,\n2,3,,')).toEqual({
      headers: ['a', 'b'],
      rows: [
        { line: 3, cells: ['1', ''] },
        { line: 5, cells: ['2', '3'] },
      ],
    })
  })
  it('能读回本项目导出的内容，包括防公式注入时补的单引号', () => {
    const rows = [
      ['名称', '备注'],
      ['=1+1', '含"引号"，和,逗号'],
      ['-5', "it's"],
    ]
    expect(table(toDelimited(rows, ',')).rows.map((row) => row.cells)).toEqual(rows.slice(1))
  })
  it('结构有问题时整份拒绝，并指出行号', () => {
    expect(parse('')).toEqual({ ok: false, error: { code: 'empty' } })
    expect(parse('a,b\n')).toEqual({ ok: false, error: { code: 'noRows' } })
    expect(parse('a,b\n1,2\n3,"x\n4,5')).toEqual({ ok: false, error: { code: 'quote', line: 3 } })
    expect(parse('a,b\n1,2\n3,4,5')).toEqual({ ok: false, error: { code: 'columns', lines: [3] } })
    expect(parse('a\n1\n2\n3', 2)).toEqual({ ok: false, error: { code: 'tooMany', count: 3 } })
  })
})

const fields: ImportField[] = [
  { key: 'name', header: '姓名', type: 'text', required: true, aliases: ['full name'] },
  { key: 'email', header: '邮箱', type: 'text', required: true, unique: true, validate: (value) => (value.includes('@') ? undefined : '格式不对') },
  { key: 'role', header: '角色', type: 'select', required: true, defaultValue: 'viewer', options: [{ value: 'viewer', label: '访客' }, { value: 'admin', label: '管理员' }] },
]
const build = (text: string) => {
  const data = table(text)
  return buildRows(data, autoMap(data.headers, fields), fields)
}
const check = (text: string, rejected = {}) => {
  const rows = build(text)
  return findIssues(rows, fields, { duplicates: findDuplicates(rows, fields), rejected })
}

describe('列对应', () => {
  it('忽略大小写、空格、下划线与全角字符，每列只用一次', () => {
    expect(autoMap(['E-Mail', 'Full_Name', '角 色', '邮箱'], fields)).toEqual({ name: 1, email: 0, role: 2 })
    expect(autoMap(['ＮＡＭＥ', 'name'], fields)).toEqual({ name: 0, email: null, role: null })
  })
  it('没有默认值的必填字段必须有对应的列', () => {
    expect(unmappedRequired(fields, { name: 0, email: null, role: null }).map((field) => field.key)).toEqual(['email'])
  })
})

describe('取值与校验', () => {
  it('选项按名称或值识别，留空用默认值，无法识别时保留原文', () => {
    const rows = build('姓名,邮箱,角色\n甲,a@x,管理员\n乙,b@x,ADMIN\n丙,c@x,\n丁,d@x,老板')
    expect(rows.map((row) => row.role)).toEqual(['admin', 'admin', 'viewer', '老板'])
    expect(toRecord(rows[0], fields)).toEqual({ name: '甲', email: 'a@x', role: 'admin' })
  })
  it('标出必填、格式、选项与文件内重复；首次出现的行不算错', () => {
    const issues = check('姓名,邮箱,角色\n,a@x,访客\n乙,bad,访客\n丙,A@X,访客\n丁,d@x,老板\n戊,e@x,访客')
    expect([...issues].map(([id, list]) => [id, list.map(({ issue }) => issue)])).toEqual([
      ['2', [{ code: 'required' }]],
      ['3', [{ code: 'message', message: '格式不对' }]],
      ['4', [{ code: 'duplicate', line: 2 }]],
      ['5', [{ code: 'option', value: '老板' }]],
    ])
  })
  it('服务端拒绝的值按内容记住：改掉后不再报错，改回来又会出现', () => {
    const text = '姓名,邮箱\n甲,a@x\n乙,b@x'
    const rejected = addRejected({}, [{ index: 1, key: 'email', message: '已被使用' }], build(text).map((row) => toRecord(row, fields)))
    expect([...check(text, rejected).keys()]).toEqual(['3'])
    expect(check('姓名,邮箱\n甲,a@x\n乙,new@x', rejected).size).toBe(0)
    expect(check('姓名,邮箱\n乙,B@X', rejected).size).toBe(1)
  })
  it('填写的内容恰好是对象自带的属性名时不误报', () => {
    expect(findIssues(build('姓名,邮箱\nconstructor,a@x'), fields, { duplicates: {}, rejected: { name: { 甲: 'x' } } }).size).toBe(0)
  })
})

describe('合并修改', () => {
  const rows = build('姓名,邮箱\n甲,a@x\n乙,b@x\n丙,c@x')
  it('只显示部分行时，修改、删除与撤销删除都不影响其他行', () => {
    const shown = [rows[1]]
    const changed = mergeRows(rows, shown, [{ ...rows[1], name: '新' }])
    expect(changed.map((row) => row.name)).toEqual(['甲', '新', '丙'])
    const removed = mergeRows(rows, shown, [])
    expect(removed.map((row) => row.name)).toEqual(['甲', '丙'])
    expect(mergeRows(removed, [], shown)).toEqual(rows)
  })
})
