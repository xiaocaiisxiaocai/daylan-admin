'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * 元素进入视口后再挂载子组件。
 * 用于会在挂载时调用 scrollIntoView 的组件（如内联 cmdk Command）：
 * 在视口内挂载时 `block: 'nearest'` 不会滚动页面，避免长页面首屏被拉走。
 */
export function MountWhenVisible({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || visible) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.5 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [visible])

  return (
    <div ref={ref} className={className}>
      {visible ? children : null}
    </div>
  )
}
