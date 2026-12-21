'use client'

import { useMemo, useSyncExternalStore } from 'react'

/**
 * 把设计令牌（oklch）解析为 three.js / Canvas 2D 可用的十六进制色值。
 * three.js 的 Color 不支持 oklch，这里借助 Canvas 2D 让浏览器完成色彩空间转换。
 * 主题色、明暗模式切换时（<html> 的 class / data-color-theme 变化）自动重新解析。
 */

const TOKENS = {
  primary: '--primary',
  foreground: '--foreground',
  muted: '--muted-foreground',
  border: '--border',
  background: '--background',
  card: '--card',
  chart1: '--chart-1',
  chart2: '--chart-2',
  chart3: '--chart-3',
  success: '--success',
  warning: '--warning',
  destructive: '--destructive',
} as const

export type ThemeColors = Record<keyof typeof TOKENS, string>

let context: CanvasRenderingContext2D | null = null
let cachedKey = ''
let cachedSnapshot = ''

function toHex(value: string) {
  context ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!context) return '#888888'
  context.clearRect(0, 0, 1, 1)
  context.fillStyle = '#888888'
  context.fillStyle = value
  context.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

function getSnapshot() {
  const root = document.documentElement
  const key = `${root.className}|${root.dataset.colorTheme ?? ''}`
  if (key === cachedKey) return cachedSnapshot
  const styles = getComputedStyle(root)
  const colors = Object.fromEntries(
    Object.entries(TOKENS).map(([name, variable]) => [name, toHex(styles.getPropertyValue(variable).trim())]),
  )
  cachedKey = key
  cachedSnapshot = JSON.stringify(colors)
  return cachedSnapshot
}

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-color-theme'] })
  return () => observer.disconnect()
}

const FALLBACK: ThemeColors = {
  primary: '#2f6fae',
  foreground: '#1b1f27',
  muted: '#6b7280',
  border: '#e5e7eb',
  background: '#f8f9fb',
  card: '#ffffff',
  chart1: '#2f6fae',
  chart2: '#6aa3cc',
  chart3: '#b7cfe3',
  success: '#2f9e6a',
  warning: '#d9a03a',
  destructive: '#d64545',
}

export function useThemeColors(): ThemeColors {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => '')
  return useMemo(() => (snapshot ? (JSON.parse(snapshot) as ThemeColors) : FALLBACK), [snapshot])
}
