#!/usr/bin/env node
/**
 * 源码编码检查：发现非法 UTF-8 或替换字符 U+FFFD（即乱码）时退出码为 1。
 * 用法：pnpm check:encoding（建议放进 CI / pre-commit）
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'

const ROOTS = ['app', 'components', 'lib', 'hooks', 'config', 'styles', 'docs', 'tests', 'scripts', '.github', '.']
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.mts', '.css', '.md', '.json', '.yml', '.yaml'])
// 根目录（'.'）只检查直接位于其下的配置文件，子目录由上面各自的根处理；锁文件体积大且由工具生成，跳过
const SKIP_FILES = new Set(['pnpm-lock.yaml'])
const decoder = new TextDecoder('utf-8', { fatal: true })
const problems = []

function walk(dir, shallow = false) {
  let entries = []
  try {
    entries = readdirSync(dir)
  } catch {
    return
  }
  for (const name of entries) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      if (!shallow && name !== 'node_modules' && !name.startsWith('.')) walk(path)
      continue
    }
    if (!EXTENSIONS.has(extname(name)) || SKIP_FILES.has(name)) continue
    const bytes = readFileSync(path)
    let text
    try {
      text = decoder.decode(bytes)
    } catch {
      problems.push(`${path}: 不是合法的 UTF-8 编码`)
      continue
    }
    text.split('\n').forEach((line, index) => {
      if (line.includes('\uFFFD')) problems.push(`${path}:${index + 1}: ${line.trim().slice(0, 80)}`)
    })
  }
}

ROOTS.forEach((root) => walk(root, root === '.'))

if (problems.length) {
  console.error(`发现 ${problems.length} 处乱码：\n${problems.join('\n')}`)
  process.exit(1)
}
console.log('编码检查通过：未发现乱码')
