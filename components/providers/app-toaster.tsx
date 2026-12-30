'use client'

import { useSyncExternalStore } from 'react'

import { Toaster } from '@/components/ui/sonner'

const MOBILE_QUERY = '(max-width: 640px)'

function subscribe(callback: () => void) {
  const media = window.matchMedia(MOBILE_QUERY)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

/**
 * 全局通知位置与堆叠规则：
 * - 桌面：右下角。不遮挡顶栏、面包屑和页面标题，也远离主要操作区
 * - 手机：底部居中，处于拇指可达区，并避开底部安全区（Home 指示条）
 * - expand：多条通知纵向排列、互不重叠（默认的折叠堆叠会把后来的通知压在前一条上）
 * - 页面底部有操作条时整体上移（--toast-lift，见 styles/components/toast.css）：错误提示不会自动消失，不能一直盖住保存按钮
 * - 最多同时显示 3 条，更早的自动收起，避免刷屏
 */
export function AppToaster() {
  const isMobile = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  )

  return (
    <Toaster
      position={isMobile ? 'bottom-center' : 'bottom-right'}
      expand
      visibleToasts={3}
      gap={8}
      richColors
      closeButton
      offset={{ bottom: 'calc(24px + var(--toast-lift, 0px))', right: 24 }}
      mobileOffset={{ bottom: 'calc(16px + env(safe-area-inset-bottom) + var(--toast-lift, 0px))', left: 12, right: 12 }}
      toastOptions={{
        classNames: { toast: 'app-toast', closeButton: 'app-toast__close' },
        // 关闭按钮移到右上角。sonner 的样式未分层、优先级高于 @layer，只能用它暴露的变量以内联方式覆盖
        style: {
          // 注意不能写 unset：自定义属性的 unset 等于 inherit，会继承回 toaster 上的 0
          '--toast-close-button-start': 'auto',
          '--toast-close-button-end': '0',
          '--toast-close-button-transform': 'translate(35%, -35%)',
        } as React.CSSProperties,
      }}
    />
  )
}
