/**
 * 流程图的纯逻辑：自动分层布局与流程校验。不依赖任何图形库，便于测试，
 * 也可以直接用于服务端校验（保存流程前再校验一次，不能只信前端）。
 */

export type FlowKind = 'start' | 'task' | 'decision' | 'end'
export type GraphNode = { id: string; kind: FlowKind }
export type GraphEdge = { source: string; target: string }

export type LayoutOptions = {
  nodeWidth?: number
  nodeHeight?: number
  gapX?: number
  gapY?: number
  /** TB：自上而下；LR：自左向右 */
  direction?: 'TB' | 'LR'
}

/**
 * 分层布局：
 *  1. 沿 DFS 找出回边（形成环的边）并忽略，保证得到有向无环图；
 *  2. 节点所在层 = 到它的最长路径长度；
 *  3. 层内按「父节点平均位置」排序，减少连线交叉；
 *  4. 每层居中排列。
 * 孤立节点与多个起点都放在第 0 层。返回每个节点左上角坐标。
 */
export function layoutLayers(
  nodes: { id: string }[],
  edges: GraphEdge[],
  { nodeWidth = 180, nodeHeight = 64, gapX = 48, gapY = 72, direction = 'TB' }: LayoutOptions = {},
): Record<string, { x: number; y: number }> {
  const ids = nodes.map((node) => node.id)
  const known = new Set(ids)
  const valid = edges.filter((edge) => known.has(edge.source) && known.has(edge.target) && edge.source !== edge.target)

  const out = new Map<string, string[]>(ids.map((id) => [id, []]))
  const indegree = new Map<string, number>(ids.map((id) => [id, 0]))
  for (const edge of valid) {
    out.get(edge.source)?.push(edge.target)
    indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1)
  }

  // 找回边：DFS 中指向「当前路径上节点」的边
  const back = new Set<string>()
  const state = new Map<string, 1 | 2>()
  const visit = (id: string) => {
    state.set(id, 1)
    for (const next of out.get(id) ?? []) {
      if (state.get(next) === 1) back.add(`${id}->${next}`)
      else if (!state.has(next)) visit(next)
    }
    state.set(id, 2)
  }
  const roots = ids.filter((id) => (indegree.get(id) ?? 0) === 0)
  for (const id of [...roots, ...ids]) if (!state.has(id)) visit(id)

  const dag = valid.filter((edge) => !back.has(`${edge.source}->${edge.target}`))
  const parents = new Map<string, string[]>(ids.map((id) => [id, []]))
  const dagOut = new Map<string, string[]>(ids.map((id) => [id, []]))
  const dagIn = new Map<string, number>(ids.map((id) => [id, 0]))
  for (const edge of dag) {
    parents.get(edge.target)?.push(edge.source)
    dagOut.get(edge.source)?.push(edge.target)
    dagIn.set(edge.target, (dagIn.get(edge.target) ?? 0) + 1)
  }

  // 拓扑序 + 最长路径分层
  const layer = new Map<string, number>(ids.map((id) => [id, 0]))
  const queue = ids.filter((id) => dagIn.get(id) === 0)
  const remaining = new Map(dagIn)
  while (queue.length) {
    const id = queue.shift() as string
    for (const next of dagOut.get(id) ?? []) {
      layer.set(next, Math.max(layer.get(next) ?? 0, (layer.get(id) ?? 0) + 1))
      remaining.set(next, (remaining.get(next) ?? 1) - 1)
      if (remaining.get(next) === 0) queue.push(next)
    }
  }

  const rows: string[][] = []
  for (const id of ids) {
    const index = layer.get(id) ?? 0
    ;(rows[index] ??= []).push(id)
  }

  // 层内排序：按父节点在上一层的平均序号（重心法）
  const order = new Map<string, number>()
  rows.forEach((row, rowIndex) => {
    if (!row) return
    if (rowIndex > 0) {
      const score = (id: string) => {
        const list = (parents.get(id) ?? []).map((parent) => order.get(parent)).filter((value): value is number => value !== undefined)
        return list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : Number.POSITIVE_INFINITY
      }
      // Array.prototype.sort 稳定：没有父节点的保持输入顺序
      row.sort((a, b) => score(a) - score(b))
    }
    row.forEach((id, position) => order.set(id, position))
  })

  const span = direction === 'TB' ? nodeWidth + gapX : nodeHeight + gapX
  const step = direction === 'TB' ? nodeHeight + gapY : nodeWidth + gapY
  const widest = Math.max(1, ...rows.map((row) => row?.length ?? 0))
  const result: Record<string, { x: number; y: number }> = {}
  rows.forEach((row, rowIndex) => {
    if (!row) return
    const offset = ((widest - row.length) * span) / 2
    row.forEach((id, position) => {
      const along = offset + position * span
      const across = rowIndex * step
      result[id] = direction === 'TB' ? { x: along, y: across } : { x: across, y: along }
    })
  })
  return result
}

export type FlowIssueCode =
  | 'no-start'
  | 'multiple-start'
  | 'no-end'
  | 'start-has-incoming'
  | 'end-has-outgoing'
  | 'decision-branches'
  | 'dead-end'
  | 'unreachable'
  | 'cycle'

export type FlowIssue = { code: FlowIssueCode; severity: 'error' | 'warning'; nodeIds: string[] }

/** 流程校验：能不能走通、有没有悬空的节点。error 不允许保存，warning 只是提醒 */
export function validateFlow(nodes: GraphNode[], edges: GraphEdge[]): FlowIssue[] {
  const known = new Set(nodes.map((node) => node.id))
  const valid = edges.filter((edge) => known.has(edge.source) && known.has(edge.target))
  const outgoing = new Map<string, string[]>(nodes.map((node) => [node.id, []]))
  const incoming = new Map<string, number>(nodes.map((node) => [node.id, 0]))
  for (const edge of valid) {
    outgoing.get(edge.source)?.push(edge.target)
    incoming.set(edge.target, (incoming.get(edge.target) ?? 0) + 1)
  }

  const issues: FlowIssue[] = []
  const push = (code: FlowIssueCode, severity: FlowIssue['severity'], nodeIds: string[] = []) => issues.push({ code, severity, nodeIds })
  const ofKind = (kind: FlowKind) => nodes.filter((node) => node.kind === kind)

  const starts = ofKind('start')
  if (starts.length === 0) push('no-start', 'error')
  if (starts.length > 1) push('multiple-start', 'error', starts.map((node) => node.id))
  if (ofKind('end').length === 0) push('no-end', 'error')

  const startWithInput = starts.filter((node) => (incoming.get(node.id) ?? 0) > 0)
  if (startWithInput.length) push('start-has-incoming', 'error', startWithInput.map((node) => node.id))

  const endWithOutput = ofKind('end').filter((node) => (outgoing.get(node.id)?.length ?? 0) > 0)
  if (endWithOutput.length) push('end-has-outgoing', 'error', endWithOutput.map((node) => node.id))

  const thinDecision = ofKind('decision').filter((node) => (outgoing.get(node.id)?.length ?? 0) < 2)
  if (thinDecision.length) push('decision-branches', 'error', thinDecision.map((node) => node.id))

  const deadEnds = nodes.filter((node) => node.kind !== 'end' && node.kind !== 'decision' && (outgoing.get(node.id)?.length ?? 0) === 0)
  if (deadEnds.length) push('dead-end', 'error', deadEnds.map((node) => node.id))

  // 可达性：从所有起点出发
  if (starts.length) {
    const seen = new Set<string>()
    const stack = starts.map((node) => node.id)
    while (stack.length) {
      const id = stack.pop() as string
      if (seen.has(id)) continue
      seen.add(id)
      stack.push(...(outgoing.get(id) ?? []))
    }
    const unreachable = nodes.filter((node) => !seen.has(node.id))
    if (unreachable.length) push('unreachable', 'error', unreachable.map((node) => node.id))
  }

  // 环：重试 / 驳回回退是合法的业务场景，只提醒，不阻止保存
  const state = new Map<string, 1 | 2>()
  const inCycle = new Set<string>()
  const path: string[] = []
  const visit = (id: string) => {
    state.set(id, 1)
    path.push(id)
    for (const next of outgoing.get(id) ?? []) {
      if (state.get(next) === 1) path.slice(path.indexOf(next)).forEach((member) => inCycle.add(member))
      else if (!state.has(next)) visit(next)
    }
    path.pop()
    state.set(id, 2)
  }
  for (const node of nodes) if (!state.has(node.id)) visit(node.id)
  if (inCycle.size) push('cycle', 'warning', [...inCycle])

  return issues
}
