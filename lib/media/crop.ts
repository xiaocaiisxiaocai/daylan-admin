/**
 * 图片裁剪几何（纯函数）
 * 裁剪框固定，图片在框后平移 / 缩放 / 旋转；图片始终盖满裁剪框，导出不会出现透明边。
 */

export type Size = { width: number; height: number }
export type Point = { x: number; y: number }
export type Rect = Point & Size
export type Rotation = 0 | 90 | 180 | 270

/** 旋转 90 / 270 度后宽高互换 */
export function rotatedSize(image: Size, rotation: Rotation): Size {
  return rotation % 180 === 0 ? image : { width: image.height, height: image.width }
}

/** 图片恰好盖满裁剪框的缩放比 */
export function coverScale(image: Size, frame: Size, rotation: Rotation): number {
  const size = rotatedSize(image, rotation)
  return Math.max(frame.width / size.width, frame.height / size.height)
}

/** offset 为图片中心相对裁剪框中心的位移（屏幕像素）；限制在不露边的范围内 */
export function clampOffset(offset: Point, image: Size, frame: Size, zoom: number, rotation: Rotation): Point {
  const size = rotatedSize(image, rotation)
  const scale = coverScale(image, frame, rotation) * zoom
  const maxX = Math.max(0, (size.width * scale - frame.width) / 2)
  const maxY = Math.max(0, (size.height * scale - frame.height) / 2)
  // + 0 把 -0 归一为 0，避免写进样式出现 -0px
  return { x: Math.min(maxX, Math.max(-maxX, offset.x)) + 0, y: Math.min(maxY, Math.max(-maxY, offset.y)) + 0 }
}

/** 裁剪框对应的原图区域（旋转后的坐标系，单位为原图像素） */
export function cropRect(image: Size, frame: Size, zoom: number, rotation: Rotation, offset: Point): Rect {
  const size = rotatedSize(image, rotation)
  const scale = coverScale(image, frame, rotation) * zoom
  const safe = clampOffset(offset, image, frame, zoom, rotation)
  const width = frame.width / scale
  const height = frame.height / scale
  return {
    x: size.width / 2 - safe.x / scale - width / 2,
    y: size.height / 2 - safe.y / scale - height / 2,
    width,
    height,
  }
}

/** 输出尺寸：不放大原图（放大只会变糊、变大），并限制最长边 */
export function outputSize(rect: Size, maxSide: number): Size {
  const ratio = Math.min(1, maxSide / Math.max(rect.width, rect.height))
  return { width: Math.max(1, Math.round(rect.width * ratio)), height: Math.max(1, Math.round(rect.height * ratio)) }
}
