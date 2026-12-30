'use client'

import { useRouter } from 'next/navigation'
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { useI18n } from '@/components/providers/preferences-provider'

type UnsavedChangesValue = {
  /** 登记一处未保存的内容，返回取消登记的函数 */
  register: () => () => void
  /** 没有未保存的内容时立即执行，否则先询问 */
  confirmLeave: (action: () => void) => void
  /** 询问框是否打开：点它的按钮对下层的 Sheet 来说是「点了外面」，不应再触发一次关闭 */
  isAsking: () => boolean
}

const UnsavedChangesContext = createContext<UnsavedChangesValue | null>(null)

/** TypeScript 自带的类型里还没有 Navigation API，只声明用到的部分 */
type NavigateEvent = Event & { navigationType: string; destination: { url: string; key: string } }
type NavigationApi = EventTarget & { traverseTo: (key: string) => { committed: Promise<unknown>; finished: Promise<unknown> } }

/** 换页才需要询问；同一页面内的锚点、查询参数变化不会丢内容 */
const leavesPage = (url: URL) => url.origin === window.location.origin && url.pathname !== window.location.pathname

/**
 * 离开前提醒：页面用 useUnsavedChanges(dirty) 声明有没有未保存的内容，这里统一拦截
 *  - 站内链接（菜单、面包屑、用户菜单等）
 *  - 用 router.push 跳转的地方：先经过 useConfirmLeave()
 *  - 浏览器前进 / 后退：依赖 Navigation API，不支持的旧浏览器不拦截
 *  - 刷新、关闭标签页：浏览器自带的提示，文案不可定制
 */
export function UnsavedChangesProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  const router = useRouter()
  const guards = useRef(new Set<symbol>())
  const asking = useRef(false)
  /** 用户已确认离开：整页跳转还会触发 beforeunload，不要再问第二次 */
  const leaving = useRef(false)
  const [action, setAction] = useState<(() => void) | null>(null)

  const confirmLeave = useCallback((next: () => void) => {
    if (!guards.current.size || leaving.current) return next()
    asking.current = true
    setAction(() => next)
  }, [])

  const register = useCallback(() => {
    const id = Symbol('unsaved')
    guards.current.add(id)
    return () => {
      guards.current.delete(id)
      if (!guards.current.size) leaving.current = false
    }
  }, [])

  const close = () => {
    setAction(null)
    // 等这次点击处理完再放开，见 isAsking 的说明
    setTimeout(() => (asking.current = false))
  }

  useEffect(() => {
    const blocked = () => guards.current.size > 0 && !leaving.current

    const onClick = (event: MouseEvent) => {
      if (!blocked() || event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
      const url = new URL(link.href)
      if (!leavesPage(url)) return
      // next/link 看到 defaultPrevented 就不会导航；事件继续传递，菜单才能正常收起
      event.preventDefault()
      confirmLeave(() => router.push(url.pathname + url.search + url.hash))
    }

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (blocked()) event.preventDefault()
    }

    const navigation = (window as unknown as { navigation?: NavigationApi }).navigation
    const onNavigate = (raw: Event) => {
      const event = raw as NavigateEvent
      if (event.navigationType !== 'traverse' || !event.cancelable || !blocked()) return
      if (!leavesPage(new URL(event.destination.url))) return
      event.preventDefault()
      const { key } = event.destination
      confirmLeave(() => {
        const result = navigation?.traverseTo(key)
        result?.committed.catch(() => undefined)
        result?.finished.catch(() => undefined)
      })
    }

    // 捕获阶段：要早于 next/link 自己的点击处理
    window.addEventListener('click', onClick, true)
    window.addEventListener('beforeunload', onBeforeUnload)
    navigation?.addEventListener('navigate', onNavigate)
    return () => {
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('beforeunload', onBeforeUnload)
      navigation?.removeEventListener('navigate', onNavigate)
    }
  }, [confirmLeave, router])

  const value = useMemo<UnsavedChangesValue>(
    () => ({ register, confirmLeave, isAsking: () => asking.current }),
    [register, confirmLeave],
  )

  return (
    <UnsavedChangesContext value={value}>
      {children}
      <ConfirmDialog
        open={action !== null}
        onOpenChange={(open) => !open && close()}
        title={t('common.discardTitle')}
        description={t('common.discardDesc')}
        confirmLabel={t('common.discard')}
        cancelLabel={t('common.keepEditing')}
        onConfirm={() => {
          leaving.current = true
          // 离开没有成功（例如退出登录失败）时恢复提醒
          setTimeout(() => (leaving.current = false), 3000)
          action?.()
        }}
      />
    </UnsavedChangesContext>
  )
}

function useUnsavedChangesContext() {
  const context = use(UnsavedChangesContext)
  if (!context) throw new Error('useUnsavedChanges must be used within UnsavedChangesProvider')
  return context
}

/** 表单里调用：dirty 为 true 期间，离开页面前会询问 */
export function useUnsavedChanges(dirty: boolean) {
  const { register } = useUnsavedChangesContext()
  useEffect(() => (dirty ? register() : undefined), [dirty, register])
}

/** 用代码跳转或关闭浮层前调用 */
export function useConfirmLeave() {
  const { confirmLeave, isAsking } = useUnsavedChangesContext()
  return { confirmLeave, isAsking }
}
