'use client'

import { useI18n } from '@/components/providers/preferences-provider'
import { useHydrated } from '@/hooks/use-hydrated'
import { formatDate } from '@/lib/format'

/**
 * 显示一个时刻对应的日期（创建时间、下单时间），按用户本地时区。
 * 服务端不知道用户的时区：直接在渲染时格式化，两边会差一天并触发 hydration 报错。
 * 首帧统一输出 UTC 日期，hydration 后换成本地日期（与 RelativeTime、日期筛选的口径一致）。
 */
export function LocalDate({ value, withTime = false, className }: { value: string | number | Date; withTime?: boolean; className?: string }) {
  const { locale } = useI18n()
  const hydrated = useHydrated()
  return (
    <time dateTime={new Date(value).toISOString()} className={className}>
      {formatDate(value, locale, withTime, hydrated ? undefined : 'UTC')}
    </time>
  )
}
