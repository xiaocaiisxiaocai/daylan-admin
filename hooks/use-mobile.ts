import * as React from "react"

const MOBILE_BREAKPOINT = 768

/** 事件处理里直接读取当前宽度，不依赖稍后才更新的 useIsMobile() */
export const isMobileViewport = () => window.innerWidth < MOBILE_BREAKPOINT

/**
 * 当前是否为手机宽度。服务端与首帧一律为 false，之后更新为实际值。
 * 结果不要放进包住整个页面的 context，原因见 components/ui/sidebar.tsx 的 useSidebar。
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(isMobileViewport())
    }
    mql.addEventListener("change", onChange)
    onChange()
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
