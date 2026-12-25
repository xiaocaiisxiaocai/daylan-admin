'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { useHydrated } from '@/hooks/use-hydrated'

/**
 * 内容取决于用户的「今天」（日历、近 N 天的图表）时使用：服务端不知道用户的时区，
 * 算出的今天可能差一天，会触发 hydration 报错并丢失用户的点击。
 * 首帧显示占位，随后按浏览器本地日期渲染；`className` 应给出与内容相近的尺寸，避免页面跳动。
 * 只显示一个时刻时用更轻量的 `<LocalDate>` / `<RelativeTime>`。
 */
export function ClientOnly({ className, children }: { className?: string; children: React.ReactNode }) {
  return useHydrated() ? children : <Skeleton className={className} aria-hidden="true" />
}
