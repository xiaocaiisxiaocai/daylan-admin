import { describe, expect, it } from 'vitest'

import { isSafeLinkUrl, normalizeLinkUrl } from '@/lib/editors/link'
import { layoutLayers, validateFlow, type GraphEdge, type GraphNode } from '@/lib/flow/graph'

describe('isSafeLinkUrl', () => {
  it('放行 http / https / mailto / tel、站内路径与锚点', () => {
    for (const ok of ['https://example.com', 'http://example.com/a?b=1', 'mailto:a@b.com', 'tel:+8613800138000', '/docs/a', '#section', 'HTTPS://EXAMPLE.COM']) {
      expect(isSafeLinkUrl(ok), ok).toBe(true)
    }
  })
  it('拒绝 javascript: / data: / vbscript: / file: 等，包括大小写与空白混淆', () => {
    for (const bad of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      ' javascript:alert(1)',
      'java\nscript:alert(1)',
      'java\tscript:alert(1)',
      'jav&#x61;script:alert(1)'.replace('&#x61;', '\u0000a'),
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      '\u200bjavascript:alert(1)',
    ]) {
      expect(isSafeLinkUrl(bad), JSON.stringify(bad)).toBe(false)
    }
  })
  it('拒绝协议相对地址与空值', () => {
    expect(isSafeLinkUrl('//evil.com')).toBe(false)
    // 浏览器把 `\` 当 `/`、并忽略制表符 / 换行，这些写法同样指向外部站点
    for (const bad of ['/\\evil.com', '\\\\evil.com', '/\t/evil.com', '/\n/evil.com', '/\u200b/evil.com', '/\\/evil.com']) {
      expect(isSafeLinkUrl(bad), JSON.stringify(bad)).toBe(false)
      expect(normalizeLinkUrl(bad), JSON.stringify(bad)).toBeNull()
    }
    expect(isSafeLinkUrl('/docs/a/b')).toBe(true)
    expect(isSafeLinkUrl('')).toBe(false)
    expect(isSafeLinkUrl('   ')).toBe(false)
    expect(isSafeLinkUrl(null)).toBe(false)
    expect(isSafeLinkUrl(undefined)).toBe(false)
    expect(isSafeLinkUrl('example')).toBe(false)
  })
})

describe('normalizeLinkUrl', () => {
  it('补全域名与邮箱，保留已有的安全地址', () => {
    expect(normalizeLinkUrl('example.com')).toBe('https://example.com')
    expect(normalizeLinkUrl('example.com/a/b?c=1')).toBe('https://example.com/a/b?c=1')
    expect(normalizeLinkUrl('a@b.com')).toBe('mailto:a@b.com')
    expect(normalizeLinkUrl('  https://x.dev  ')).toBe('https://x.dev')
    expect(normalizeLinkUrl('/local')).toBe('/local')
  })
  it('不安全或无法识别返回 null', () => {
    expect(normalizeLinkUrl('javascript:alert(1)')).toBeNull()
    expect(normalizeLinkUrl('java script:alert(1)')).toBeNull()
    expect(normalizeLinkUrl('随便写点什么')).toBeNull()
    expect(normalizeLinkUrl('')).toBeNull()
  })
})

const n = (id: string, kind: GraphNode['kind'] = 'task'): GraphNode => ({ id, kind })
const e = (source: string, target: string): GraphEdge => ({ source, target })

describe('layoutLayers', () => {
  it('链式流程逐层向下，x 对齐', () => {
    const pos = layoutLayers([n('a'), n('b'), n('c')], [e('a', 'b'), e('b', 'c')])
    expect(pos.a!.y).toBeLessThan(pos.b!.y)
    expect(pos.b!.y).toBeLessThan(pos.c!.y)
    expect(pos.a!.x).toBe(pos.b!.x)
  })
  it('分支：同层节点水平排开且互不重叠，父节点居中于两个子节点', () => {
    const pos = layoutLayers([n('a'), n('b'), n('c')], [e('a', 'b'), e('a', 'c')], { nodeWidth: 100, gapX: 20 })
    expect(pos.b!.y).toBe(pos.c!.y)
    expect(Math.abs(pos.b!.x - pos.c!.x)).toBeGreaterThanOrEqual(100)
    expect(pos.a!.x + 0).toBeCloseTo((pos.b!.x + pos.c!.x) / 2, 5)
  })
  it('汇合节点位于最长路径的下一层', () => {
    // a→b→c→d 与 a→d：d 应在第 3 层
    const pos = layoutLayers([n('a'), n('b'), n('c'), n('d')], [e('a', 'b'), e('b', 'c'), e('c', 'd'), e('a', 'd')], { nodeHeight: 10, gapY: 10 })
    expect(pos.d!.y).toBe(3 * 20)
  })
  it('有环时不会死循环，所有节点都有坐标', () => {
    const pos = layoutLayers([n('a'), n('b'), n('c')], [e('a', 'b'), e('b', 'c'), e('c', 'a')])
    expect(Object.keys(pos).sort()).toEqual(['a', 'b', 'c'])
  })
  it('孤立节点与多个起点都在第 0 层；忽略指向不存在节点的边与自环', () => {
    const pos = layoutLayers([n('a'), n('b'), n('x')], [e('a', 'b'), e('x', 'x'), e('a', 'ghost')])
    expect(pos.a!.y).toBe(0)
    expect(pos.x!.y).toBe(0)
    expect(pos.b!.y).toBeGreaterThan(0)
  })
  it('LR 方向时层沿 x 增长', () => {
    const pos = layoutLayers([n('a'), n('b')], [e('a', 'b')], { direction: 'LR' })
    expect(pos.b!.x).toBeGreaterThan(pos.a!.x)
    expect(pos.b!.y).toBe(pos.a!.y)
  })
  it('空图', () => {
    expect(layoutLayers([], [])).toEqual({})
  })
})

describe('validateFlow', () => {
  const codes = (nodes: GraphNode[], edges: GraphEdge[]) => validateFlow(nodes, edges).map((issue) => issue.code)

  const good: [GraphNode[], GraphEdge[]] = [
    [n('s', 'start'), n('t'), n('d', 'decision'), n('ok', 'end'), n('no', 'end')],
    [e('s', 't'), e('t', 'd'), e('d', 'ok'), e('d', 'no')],
  ]

  it('合法流程没有任何问题', () => {
    expect(validateFlow(...good)).toEqual([])
  })
  it('缺少起点 / 终点；多个起点', () => {
    expect(codes([n('t'), n('e', 'end')], [e('t', 'e')])).toContain('no-start')
    expect(codes([n('s', 'start'), n('t')], [e('s', 't')])).toContain('no-end')
    expect(codes([n('a', 'start'), n('b', 'start'), n('e', 'end')], [e('a', 'e'), e('b', 'e')])).toContain('multiple-start')
  })
  it('起点有入边、终点有出边', () => {
    const issues = validateFlow([n('s', 'start'), n('t'), n('e', 'end')], [e('s', 't'), e('t', 's'), e('t', 'e'), e('e', 't')])
    expect(issues.map((i) => i.code)).toEqual(expect.arrayContaining(['start-has-incoming', 'end-has-outgoing']))
  })
  it('判断节点至少两个分支；普通节点不能悬空', () => {
    const issues = validateFlow([n('s', 'start'), n('d', 'decision'), n('t'), n('e', 'end')], [e('s', 'd'), e('d', 'e')])
    const byCode = Object.fromEntries(issues.map((i) => [i.code, i.nodeIds]))
    expect(byCode['decision-branches']).toEqual(['d'])
    expect(byCode['dead-end']).toEqual(['t'])
  })
  it('不可达节点会被指出（即使它自己连着终点）', () => {
    const issues = validateFlow([n('s', 'start'), n('e', 'end'), n('orphan'), n('e2', 'end')], [e('s', 'e'), e('orphan', 'e2')])
    expect(issues.find((i) => i.code === 'unreachable')?.nodeIds.sort()).toEqual(['e2', 'orphan'])
  })
  it('环只是警告（驳回重试是合法场景）', () => {
    const issues = validateFlow(
      [n('s', 'start'), n('t'), n('d', 'decision'), n('e', 'end')],
      [e('s', 't'), e('t', 'd'), e('d', 't'), e('d', 'e')],
    )
    const cycle = issues.find((i) => i.code === 'cycle')
    expect(cycle?.severity).toBe('warning')
    expect(cycle?.nodeIds.sort()).toEqual(['d', 't'])
    expect(issues.filter((i) => i.severity === 'error')).toEqual([])
  })
  it('空图只提示缺少起点与终点', () => {
    expect(codes([], [])).toEqual(['no-start', 'no-end'])
  })
})
