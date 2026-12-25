import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * 服务端渲染与 hydration 首帧为 false，之后为 true。
 * 用于输出依赖浏览器环境（时区、平台）的内容：首帧与服务端保持一致，随后再换成本地结果。
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
