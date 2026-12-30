/**
 * 树的勾选规则（纯函数）
 * 叶子节点是唯一依据：父节点的状态由它下面的叶子推算，不看父节点自己的 id 是否在勾选列表里。
 * 这样「只存了叶子」和「父子都存了」两种数据显示一致。
 */
export type TreeNode = { id: string; label: string; children?: TreeNode[] }

const leafIds = (node: TreeNode): string[] => (node.children?.length ? node.children.flatMap(leafIds) : [node.id])

export function checkState(node: TreeNode, checked: ReadonlySet<string>): boolean | 'mixed' {
  const leaves = leafIds(node)
  const count = leaves.filter((id) => checked.has(id)).length
  if (count === 0) return false
  return count === leaves.length ? true : 'mixed'
}

/**
 * 切换一个节点（连同全部子孙），返回新的勾选列表。
 * 父节点的 id 只在其叶子全部勾选时才出现：取消一个叶子会同时移除祖先，否则按 id 保存权限时会多授权。
 * 不在树里的 id（例如尚未加载的分支）原样保留。
 */
export function toggleChecked(nodes: TreeNode[], checked: ReadonlySet<string>, target: TreeNode): string[] {
  const next = new Set(checked)
  const on = checkState(target, checked) !== true
  for (const id of leafIds(target)) {
    if (on) next.add(id)
    else next.delete(id)
  }
  const syncBranches = (items: TreeNode[]) => {
    for (const node of items) {
      if (!node.children?.length) continue
      syncBranches(node.children)
      if (checkState(node, next) === true) next.add(node.id)
      else next.delete(node.id)
    }
  }
  syncBranches(nodes)
  return [...next]
}

/** Tab 键停靠的节点：优先上次聚焦的；它不存在（数据后到、被收起）时退回第一个，保证树始终能用键盘进入 */
export function tabStop(visibleIds: string[], focusedId: string | null): string | null {
  return focusedId !== null && visibleIds.includes(focusedId) ? focusedId : (visibleIds[0] ?? null)
}
