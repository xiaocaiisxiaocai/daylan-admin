/**
 * 表格复制 / 导出
 * - 复制使用制表符分隔（TSV）：粘贴到 Excel / Numbers / 飞书表格 / Google Sheets 时自动分列
 * - 导出 CSV 带 UTF-8 BOM：Windows Excel 直接双击打开中文不乱码
 */

/**
 * 防公式注入：Excel / Numbers / Sheets 会把以 = + - @（以及制表符、回车）开头的单元格当公式执行，
 * 例如姓名填成 `=HYPERLINK("http://evil","点我")`。按 OWASP 建议在前面补一个单引号，让它按文本显示。
 * 纯数字（金额、负数、带 + 号的电话）本身无害，保持原样，不改变数据。
 */
const FORMULA_TRIGGER = /^[=+\-@\t\r]/
const PLAIN_NUMBER = /^[+-]?\d+(\.\d+)?$/

export function neutralizeFormula(value: string) {
  return FORMULA_TRIGGER.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value
}

function escapeCell(raw: string, separator: string) {
  const value = neutralizeFormula(raw)
  const needsQuote = value.includes(separator) || value.includes('"') || value.includes('\n') || value.includes('\r')
  return needsQuote ? `"${value.replace(/"/g, '""')}"` : value
}

export function toDelimited(rows: string[][], separator: '\t' | ',' = '\t') {
  return rows.map((row) => row.map((cell) => escapeCell(cell, separator)).join(separator)).join('\r\n')
}

/**
 * 写入剪贴板。优先使用异步 Clipboard API；
 * 它不可用（http、部分内嵌 WebView）或被拒绝（未授予权限、页面失去焦点、iframe 未开放 clipboard-write）时，
 * 回退到 execCommand，两者都失败才报错。
 */
export async function copyText(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // 继续走回退方案
    }
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const ok = document.execCommand('copy')
  textarea.remove()
  if (!ok) throw new Error('copy failed')
}

export function downloadCsv(filename: string, rows: string[][]) {
  const blob = new Blob([`\uFEFF${toDelimited(rows, ',')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
