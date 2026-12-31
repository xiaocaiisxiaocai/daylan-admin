/**
 * 补全本机保存的列顺序（纯函数）。
 * 保存之后代码里可能增加或删除了列：新列放在它原本的前一列之后，不存在的列去掉。
 * 不处理的话，TanStack Table 会把新列一律排到最后，跑到操作列后面。
 */
export function completeColumnOrder(saved: readonly string[], natural: readonly string[]): string[] {
  if (!saved.length) return []
  const order = saved.filter((id) => natural.includes(id))
  natural.forEach((id, index) => {
    if (order.includes(id)) return
    const previous = natural[index - 1]
    // 前面的列此时都已在 order 里；没有前一列时放到最前
    order.splice(previous === undefined ? 0 : order.indexOf(previous) + 1, 0, id)
  })
  return order
}
