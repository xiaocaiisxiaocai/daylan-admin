'use client'

import { useEffect, useRef } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { formatTime, parseTime } from '@/lib/datetime/time'

function Column({
  label,
  values,
  selected,
  onSelect,
}: {
  label: string
  values: number[]
  selected: number | null
  onSelect: (value: number) => void
}) {
  const list = useRef<HTMLUListElement>(null)

  // 当前值滚动到列表中央。只滚动列表自身：scrollIntoView 会连带滚动整个页面
  useEffect(() => {
    const active = list.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (list.current && active) {
      list.current.scrollTop = active.offsetTop - list.current.clientHeight / 2 + active.clientHeight / 2
    }
  }, [selected])

  // 只有当前值（未选时是第一项）可以 Tab 到达，其余用方向键移动：
  // 既符合 listbox 的键盘约定，也避免弹层打开时焦点落在第一项而把列表滚回顶部
  const tabbable = selected ?? values[0]

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    const next = step ? values[index + step] : event.key === 'Home' ? values[0] : event.key === 'End' ? values.at(-1) : undefined
    if (next === undefined) return
    event.preventDefault()
    onSelect(next)
    // 等选中状态渲染完成后，把焦点移到新的选中项
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true }))
  }

  return (
    <div className="time-picker__column">
      <span className="time-picker__label">{label}</span>
      <ul ref={list} role="listbox" aria-label={label} className="time-picker__list">
        {values.map((value, index) => (
          <li key={value} role="presentation">
            <button
              type="button"
              role="option"
              aria-selected={value === selected}
              tabIndex={value === tabbable ? 0 : -1}
              className="time-picker__option tabular"
              onClick={() => onSelect(value)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              {String(value).padStart(2, '0')}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const HOURS = Array.from({ length: 24 }, (_, i) => i)

/** 时 / 分（可选秒）滚动列，时间选择、日期时间选择、时间范围选择共用 */
export function TimeColumns({
  value,
  onChange,
  minuteStep = 5,
  withSeconds = false,
}: {
  value: string | null
  onChange: (value: string) => void
  minuteStep?: number
  withSeconds?: boolean
}) {
  const { t } = useI18n()
  const parts = parseTime(value)
  const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => i * minuteStep)
  const seconds = Array.from({ length: 12 }, (_, i) => i * 5)
  const emit = (next: Partial<{ hours: number; minutes: number; seconds: number }>) =>
    onChange(formatTime({ hours: parts?.hours ?? 0, minutes: parts?.minutes ?? 0, seconds: parts?.seconds ?? 0, ...next }, withSeconds))

  return (
    <div className="time-picker__columns">
      <Column label={t('adv.time.hour')} values={HOURS} selected={parts?.hours ?? null} onSelect={(hours) => emit({ hours })} />
      <Column label={t('adv.time.minute')} values={minutes} selected={parts?.minutes ?? null} onSelect={(next) => emit({ minutes: next })} />
      {withSeconds ? (
        <Column label={t('datetime.second')} values={seconds} selected={parts?.seconds ?? null} onSelect={(next) => emit({ seconds: next })} />
      ) : null}
    </div>
  )
}
