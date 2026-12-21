'use client'

import { useCallback, useState, useSyncExternalStore } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { COMMON_TIME_ZONES, formatInTimeZone, getTimeZoneOffsetLabel } from '@/lib/datetime/time'
import { formatRelative } from '@/lib/format'

/**
 * 当前时间，按 intervalMs 对齐更新。服务端与首帧返回 null：
 * 服务端渲染的时刻与用户打开页面的时刻不同，直接渲染会造成 hydration 不一致。
 */
export function useNow(intervalMs = 1000): number | null {
  const subscribe = useCallback(
    (notify: () => void) => {
      const timer = setInterval(notify, intervalMs)
      return () => clearInterval(timer)
    },
    [intervalMs],
  )
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / intervalMs) * intervalMs,
    () => null,
  )
}

/**
 * 实时时钟，可切换时区。
 * 读屏器不会逐秒播报（role="timer" 默认 aria-live="off"）；显示的时区使用 IANA 名称，
 * 偏移量（GMT+8）由 Intl 计算，夏令时自动正确。
 */
export function LiveClock({ defaultZone = 'Asia/Shanghai' }: { defaultZone?: string }) {
  const { t, locale } = useI18n()
  const now = useNow(1000)
  const [zone, setZone] = useState(defaultZone)
  const date = now === null ? null : new Date(now)

  return (
    <div className="clock">
      <div className="clock__face" role="timer" aria-label={t('datetime.clock')}>
        <time className="clock__time tabular" dateTime={date?.toISOString()}>
          {date ? formatInTimeZone(date, zone) : '--:--:--'}
        </time>
        <span className="clock__date">
          {date
            ? new Intl.DateTimeFormat(locale, { timeZone: zone, dateStyle: 'full' }).format(date)
            : '\u00A0'}
        </span>
        <span className="clock__offset tabular">{date ? getTimeZoneOffsetLabel(date, zone) : '\u00A0'}</span>
      </div>
      <Select
        value={zone}
        onValueChange={(next) => next && setZone(next)}
        items={COMMON_TIME_ZONES.map((value) => ({ value, label: t(`datetime.zones.${value}`) }))}
      >
        <SelectTrigger size="sm" className="clock__zone" aria-label={t('datetime.timeZone')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {COMMON_TIME_ZONES.map((value) => (
              <SelectItem key={value} value={value}>
                {t(`datetime.zones.${value}`)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}

/**
 * 相对时间（「3 分钟前」）。每 30 秒刷新；悬停显示精确时间。
 * 首帧（服务端渲染）直接显示精确时间，挂载后切换为相对时间，避免 hydration 不一致。
 */
export function RelativeTime({ value, className }: { value: string | number | Date; className?: string }) {
  const { locale } = useI18n()
  const now = useNow(30_000)
  const date = new Date(value)

  // 首帧（服务端渲染与 hydration）只输出与时区无关的 UTC 日期，浏览器所在时区不同也不会不一致；
  // 挂载后再换成相对时间，并用用户本地时区显示精确时间
  const initial = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(date)
  const absolute = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)

  return (
    <time dateTime={date.toISOString()} title={now === null ? undefined : absolute} className={className}>
      {now === null ? initial : formatRelative(date, locale)}
    </time>
  )
}
