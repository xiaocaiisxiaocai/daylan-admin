'use client'

import { ConstellationCanvas } from '@/components/effects/canvas-effects'

/** 404 / 错误页背景：轻量 Canvas 2D 星座连线（不加载 three.js），动效关闭时为静态画面 */
export function SystemPageBackdrop({ label }: { label: string }) {
  return <ConstellationCanvas label={label} className="system-page__backdrop" />
}
