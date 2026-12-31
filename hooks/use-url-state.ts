'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef } from 'react'

/**
 * 列表状态保存在地址栏：刷新、前进后退、分享链接都能还原。
 * update 传入要修改的参数，null 或空串表示去掉该参数。
 */
export function useUrlState() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  // 导航是异步的：连续两次修改（输入搜索后马上选角色）时，第二次必须基于第一次的结果，否则会把它覆盖掉
  const latest = useRef(searchParams.toString())
  useEffect(() => {
    latest.current = searchParams.toString()
  }, [searchParams])

  /** 除 page 外任何条件变化都会让页码回到第 1 页（否则筛选后可能停在一个不存在的页） */
  const update = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(latest.current)
      if (!('page' in patch)) next.delete('page')
      for (const [key, value] of Object.entries(patch)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      const search = next.toString()
      latest.current = search
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false })
    },
    [pathname, router],
  )

  return { searchParams, update }
}
