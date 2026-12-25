/** 手写签名（纯函数）：笔画以点列保存，渲染为 SVG 路径，任意缩放都清晰，也便于撤销 */

export type StrokePoint = readonly [x: number, y: number]
export type Stroke = readonly StrokePoint[]

const n = (value: number) => Number(value.toFixed(1))

/** 用相邻点的中点做二次贝塞尔的端点，折线变为平滑曲线；单击产生的单点画成一个圆点 */
export function strokeToPath(stroke: Stroke): string {
  const [first, ...rest] = stroke
  if (!first) return ''
  const start = `M${n(first[0])} ${n(first[1])}`
  if (!rest.length) return `${start}l0.01 0`
  let path = start
  for (let i = 1; i < stroke.length - 1; i++) {
    const [x, y] = stroke[i] as StrokePoint
    const [nx, ny] = stroke[i + 1] as StrokePoint
    path += `Q${n(x)} ${n(y)} ${n((x + nx) / 2)} ${n((y + ny) / 2)}`
  }
  const [lx, ly] = stroke.at(-1) as StrokePoint
  return `${path}L${n(lx)} ${n(ly)}`
}

/** 笔迹的外接矩形（含留白），导出时裁掉四周空白；没有笔迹返回 null */
export function strokeBounds(strokes: readonly Stroke[], padding = 0) {
  const points = strokes.flat()
  if (!points.length) return null
  let [minX, minY] = points[0] as StrokePoint
  let maxX = minX
  let maxY = minY
  for (const [x, y] of points) {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }
  return { x: minX - padding, y: minY - padding, width: maxX - minX + padding * 2, height: maxY - minY + padding * 2 }
}
