/**
 * 求和。空值跳过；去掉浮点误差（0.1 + 0.2 得到 0.3），金额合计才能与人工核对的结果一致。
 * 每加一次就修正一次：误差会逐行累积，最后才修正时，上千行的合计仍会差出去。
 */
export function sumBy<Row>(rows: readonly Row[], pick: (row: Row) => number | null | undefined): number {
  return rows.reduce((sum, row) => {
    const next = sum + (pick(row) ?? 0)
    // 整数本来就精确，15 位有效数字反而会截断更大的数
    return Number.isInteger(next) ? next : Number(next.toPrecision(15))
  }, 0)
}
