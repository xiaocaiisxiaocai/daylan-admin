import * as React from "react"

const MOBILE_BREAKPOINT = 768

/** 事件处理里直接读取当前宽度，不依赖稍后才更新的 useIsMobile() */
export const isMobileViewport = () => window.innerWidth < MOBILE_BREAKPOINT

/**
 * 当前是否为手机宽度。服务端与首帧一律为 false，之后更新为实际值。
 * 更新必须放在 startTransition 里：页面内容是流式返回的，此时可能还没完成 hydration，
 * 普通更新会让 React 丢弃服务端的内容、在客户端重新渲染一遍，期间的操作会丢失。
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      React.startTransition(() => setIsMobile(isMobileViewport()))
    }
    mql.addEventListener("change", onChange)
    onChange()
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
