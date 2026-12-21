import { describe, expect, it } from 'vitest'

import { toDelimited } from '@/lib/table/clipboard'

describe('toDelimited', () => {
  it('TSV：制表符分隔、CRLF 换行，粘贴到表格软件自动分列', () => {
    expect(toDelimited([['姓名', '角色'], ['林知远', '管理员']])).toBe('姓名\t角色\r\n林知远\t管理员')
  })
  it('CSV：含逗号、引号、换行的单元格加引号并转义', () => {
    expect(toDelimited([['a,b', 'say "hi"', 'line1\nline2', 'plain']], ',')).toBe('"a,b","say ""hi""","line1\nline2",plain')
  })
  it('TSV 下逗号不需要加引号，但含制表符的单元格需要', () => {
    expect(toDelimited([['a,b', 'x\ty']])).toBe('a,b\t"x\ty"')
  })
  it('防公式注入：以 = + - @ 开头的文本补单引号，TSV 与 CSV 都生效', () => {
    expect(toDelimited([['=SUM(A1)', '@cmd', '+1+1', '-2+3']])).toBe("'=SUM(A1)\t'@cmd\t'+1+1\t'-2+3")
    expect(toDelimited([['=HYPERLINK("http://evil","x")']], ',')).toBe(`"'=HYPERLINK(""http://evil"",""x"")"`)
    // 以制表符 / 回车开头同样会被表格软件当作公式前缀；CSV 里含回车才需要加引号，制表符不需要
    expect(toDelimited([['\t=1', '\r=1']], ',')).toBe(`'\t=1,"'\r=1"`)
  })
  it('纯数字不受影响：负数、小数、带 + 号的电话', () => {
    expect(toDelimited([['-5', '+8613800138000', '3.14', '0']])).toBe('-5\t+8613800138000\t3.14\t0')
  })
  it('中间出现的 = 不是公式', () => {
    expect(toDelimited([['a=b', 'x-y', 'me@x.com']])).toBe('a=b\tx-y\tme@x.com')
  })
  it('空数据与空单元格', () => {
    expect(toDelimited([])).toBe('')
    expect(toDelimited([['', '']])).toBe('\t')
  })
})
