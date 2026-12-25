import { describe, expect, it } from 'vitest'

import { clampOffset, coverScale, cropRect, outputSize, rotatedSize, type Rotation } from '@/lib/media/crop'
import { strokeBounds, strokeToPath } from '@/lib/media/signature'

const image = { width: 1600, height: 900 }
const frame = { width: 240, height: 240 }

describe('图片裁剪', () => {
  it('默认居中且盖满裁剪框', () => {
    expect(cropRect(image, frame, 1, 0, { x: 0, y: 0 })).toEqual({ x: 350, y: 0, width: 900, height: 900 })
  })
  it('任何旋转、缩放、位移下裁剪区都在图片内', () => {
    for (const rotation of [0, 90, 180, 270] as Rotation[]) {
      for (const zoom of [1, 1.7, 3]) {
        for (const offset of [{ x: 9999, y: -9999 }, { x: -9999, y: 9999 }, { x: 12, y: 7 }]) {
          const size = rotatedSize(image, rotation)
          const rect = cropRect(image, frame, zoom, rotation, offset)
          expect(rect.x).toBeGreaterThanOrEqual(-1e-6)
          expect(rect.y).toBeGreaterThanOrEqual(-1e-6)
          expect(rect.x + rect.width).toBeLessThanOrEqual(size.width + 1e-6)
          expect(rect.y + rect.height).toBeLessThanOrEqual(size.height + 1e-6)
        }
      }
    }
  })
  it('向右拖图片，裁剪区向左移动', () => {
    expect(cropRect(image, frame, 1, 0, { x: 40, y: 0 }).x).toBeLessThan(350)
    expect(clampOffset({ x: 0, y: 50 }, image, frame, 1, 0)).toEqual({ x: 0, y: 0 })
  })
  it('旋转后按互换的宽高计算缩放；输出不放大、限制最长边', () => {
    expect(coverScale(image, { width: 320, height: 180 }, 90)).toBeCloseTo(320 / 900)
    expect(outputSize({ width: 100, height: 50 }, 512)).toEqual({ width: 100, height: 50 })
    expect(outputSize({ width: 2000, height: 1000 }, 512)).toEqual({ width: 512, height: 256 })
  })
})

describe('手写签名', () => {
  it('空笔画、单点、多点', () => {
    expect(strokeToPath([])).toBe('')
    expect(strokeToPath([[5, 5]])).toBe('M5 5l0.01 0')
    expect(strokeToPath([[0, 0], [10, 0], [10, 10]])).toBe('M0 0Q10 0 10 5L10 10')
  })
  it('外接矩形包含留白；没有笔迹返回 null', () => {
    expect(strokeBounds([])).toBeNull()
    expect(strokeBounds([[[10, 20]], [[30, 5]]], 2)).toEqual({ x: 8, y: 3, width: 24, height: 19 })
  })
})
