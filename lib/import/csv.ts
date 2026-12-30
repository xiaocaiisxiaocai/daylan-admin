/**
 * CSV 读取（纯函数）：解码、分列、检查结构。导出见 lib/table/clipboard.ts。
 */

export type CsvRow = {
  /** 在原文件中的行号（从 1 开始），报错时用户能直接对照 */
  line: number
  cells: string[]
}
export type CsvTable = { headers: string[]; rows: CsvRow[] }

export type CsvError =
  | { code: 'binary' }
  | { code: 'empty' }
  | { code: 'noRows' }
  | { code: 'quote'; line: number }
  | { code: 'columns'; lines: number[] }
  | { code: 'tooMany'; count: number }

export type CsvResult = { ok: true; table: CsvTable } | { ok: false; error: CsvError }

/**
 * 字节转文字。中文版 Windows 的 Excel 默认把 CSV 存成 GBK，直接按 UTF-8 读会得到乱码，
 * 因此先按 UTF-8 严格解码，遇到非法字节再按 GB18030（GBK 的超集）解码。
 * 不是文本文件（例如把 .xlsx 改名为 .csv）返回 null。
 */
export function decodeCsv(bytes: Uint8Array): string | null {
  // xlsx 是 zip 包，以 PK\x03\x04 开头
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) return null
  let text: string
  if (bytes[0] === 0xff && bytes[1] === 0xfe) text = new TextDecoder('utf-16le').decode(bytes)
  else {
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      text = new TextDecoder('gb18030').decode(bytes)
    }
  }
  return text.includes('\0') ? null : text
}

/** 从第一行推断分隔符：部分地区的 Excel 用分号，从表格直接复制出来的是制表符 */
export function detectSeparator(text: string): string {
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 }
  let quoted = false
  for (const char of text.trimStart()) {
    if (char === '"') quoted = !quoted
    else if (quoted) continue
    else if (char === '\n' || char === '\r') break
    else if (char in counts) counts[char]++
  }
  const [best, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
  return count > 0 ? best : ','
}

/** 引号未闭合时返回它开始的行号：后面的内容会全部并进一个单元格，不能当作正常数据 */
function splitRecords(text: string, separator: string): { records: CsvRow[]; openQuote: number | null } {
  const records: CsvRow[] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  let line = 1
  let start = 1
  let quoteLine = 1

  const endCell = () => {
    cells.push(cell)
    cell = ''
  }
  const endRecord = () => {
    endCell()
    // 只有空白和分隔符的行是 Excel 留下的空行
    if (cells.some((value) => value.trim())) records.push({ line: start, cells })
    cells = []
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else {
        if (char === '\n') line++
        cell += char
      }
    } else if (char === '"' && cell === '') {
      quoted = true
      quoteLine = line
    } else if (char === separator) endCell()
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      endRecord()
      line++
      start = line
    } else cell += char
  }
  if (cell || cells.length) endRecord()
  return { records, openQuote: quoted ? quoteLine : null }
}

/** 本项目导出时会在公式前补单引号（见 lib/table/clipboard.ts），读回来时还原 */
const restoreFormula = (value: string) => value.replace(/^'(?=[=+\-@\t\r])/, '')

/** 第一行是列名。有内容超出表头列数时整份拒绝：多半是内容里有逗号却没加引号，后面的列已经错位 */
export function parseCsvTable(text: string, maxRows: number): CsvResult {
  const { records, openQuote } = splitRecords(text, detectSeparator(text))
  if (openQuote !== null) return { ok: false, error: { code: 'quote', line: openQuote } }
  const [head, ...body] = records
  if (!head) return { ok: false, error: { code: 'empty' } }
  if (!body.length) return { ok: false, error: { code: 'noRows' } }
  if (body.length > maxRows) return { ok: false, error: { code: 'tooMany', count: body.length } }

  const headers = head.cells.map((value) => value.trim())
  while (headers.at(-1) === '') headers.pop()
  const shifted = body.filter((row) => row.cells.slice(headers.length).some((value) => value.trim()))
  if (shifted.length) return { ok: false, error: { code: 'columns', lines: shifted.map((row) => row.line) } }

  return {
    ok: true,
    table: {
      headers,
      rows: body.map((row) => ({ line: row.line, cells: headers.map((_, index) => restoreFormula((row.cells[index] ?? '').trim())) })),
    },
  }
}
