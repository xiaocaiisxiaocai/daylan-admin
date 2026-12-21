'use client'

import { useSyncExternalStore } from 'react'

import { usePreferences } from '@/components/providers/preferences-provider'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(callback: () => void) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

/** 系统层面的「减少动态效果」 */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}

/**
 * 是否播放装饰性动效（数字滚动、粒子、3D 自转等）。
 * 用户偏好「减弱」或系统要求减少动态效果时返回 false。
 * 状态反馈类过渡（按钮按下、展开收起）不受此限制，由 CSS 统一处理。
 */
export function useMotionEnabled() {
  const { preferences } = usePreferences()
  const systemReduced = usePrefersReducedMotion()
  return preferences.motion === 'full' && !systemReduced
}
