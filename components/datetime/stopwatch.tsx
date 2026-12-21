'use client'

import { FlagIcon, PauseIcon, PlayIcon, RotateCcwIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatDuration } from '@/lib/datetime/time'

type Lap = { index: number; split: number; total: number }

/**
 * 秒表：精度百分之一秒，支持计次。
 * 用 performance.now() 的差值计时而不是累加定时器间隔，标签页被切到后台时也不会走慢。
 */
export function Stopwatch() {
  const { t } = useI18n()
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [laps, setLaps] = useState<Lap[]>([])
  const base = useRef(0)
  const startedAt = useRef(0)

  useEffect(() => {
    if (!running) return
    startedAt.current = performance.now()
    let frame = requestAnimationFrame(function tick() {
      setElapsed(base.current + performance.now() - startedAt.current)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [running])

  const toggle = () => {
    if (running) base.current = elapsed
    setRunning((value) => !value)
  }
  const lap = () => {
    const previous = laps[0]?.total ?? 0
    setLaps((list) => [{ index: list.length + 1, split: elapsed - previous, total: elapsed }, ...list])
  }
  const reset = () => {
    setRunning(false)
    setElapsed(0)
    setLaps([])
    base.current = 0
  }

  return (
    <div className="stopwatch">
      <output className="stopwatch__display tabular" aria-label={t('datetime.stopwatch')}>
        {formatDuration(elapsed, { centiseconds: true })}
      </output>
      <div className="stopwatch__actions">
        <Button onClick={toggle}>
          {running ? <PauseIcon data-icon="inline-start" /> : <PlayIcon data-icon="inline-start" />}
          {running ? t('datetime.pause') : elapsed > 0 ? t('datetime.resume') : t('datetime.start')}
        </Button>
        <Button variant="outline" disabled={!running} onClick={lap}>
          <FlagIcon data-icon="inline-start" />
          {t('datetime.lap')}
        </Button>
        <Button variant="ghost" disabled={!running && elapsed === 0} onClick={reset}>
          <RotateCcwIcon data-icon="inline-start" />
          {t('datetime.reset')}
        </Button>
      </div>
      {laps.length ? (
        <ol className="stopwatch__laps" aria-label={t('datetime.laps')}>
          {laps.map((item) => (
            <li key={item.index} className="stopwatch__lap">
              <span>{t('datetime.lapN', { n: item.index })}</span>
              <span className="tabular">{formatDuration(item.split, { centiseconds: true })}</span>
              <span className="tabular stopwatch__lap-total">{formatDuration(item.total, { centiseconds: true })}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}

const PRESET_MINUTES = [1, 5, 15, 25]

/**
 * 倒计时器（专注、烹饪、会议超时提醒）。
 * 以「结束时刻」为准计算剩余时间，暂停时记录剩余量；结束时通过 aria-live 播报一次。
 */
export function CountdownTimer({ onFinish }: { onFinish?: () => void }) {
  const { t } = useI18n()
  const [minutes, setMinutes] = useState(5)
  const total = minutes * 60_000
  const [remaining, setRemaining] = useState(total)
  const [running, setRunning] = useState(false)
  const endAt = useRef(0)
  const finished = remaining <= 0

  useEffect(() => {
    if (!running) return
    endAt.current = performance.now() + remaining
    const timer = setInterval(() => {
      const left = Math.max(0, endAt.current - performance.now())
      setRemaining(left)
      if (left === 0) {
        setRunning(false)
        onFinish?.()
      }
    }, 200)
    return () => clearInterval(timer)
    // remaining 只在启动 / 继续的那一刻读取，之后以 endAt 为准
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, onFinish])

  const choose = useCallback((next: number) => {
    setMinutes(next)
    setRemaining(next * 60_000)
    setRunning(false)
  }, [])

  return (
    <div className="stopwatch">
      <ToggleGroup
        variant="outline"
        size="sm"
        value={[String(minutes)]}
        onValueChange={(value) => value[0] && choose(Number(value[0]))}
        aria-label={t('datetime.duration')}
      >
        {PRESET_MINUTES.map((value) => (
          <ToggleGroupItem key={value} value={String(value)}>
            {t('datetime.minutes', { count: value })}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <output className="stopwatch__display tabular" aria-label={t('datetime.timer')}>
        {formatDuration(Math.ceil(remaining / 1000) * 1000)}
      </output>
      <Progress value={total ? ((total - remaining) / total) * 100 : 0} aria-label={t('datetime.timer')} />
      <div className="stopwatch__actions">
        <Button
          disabled={finished}
          onClick={() => setRunning((value) => !value)}
        >
          {running ? <PauseIcon data-icon="inline-start" /> : <PlayIcon data-icon="inline-start" />}
          {running ? t('datetime.pause') : remaining < total ? t('datetime.resume') : t('datetime.start')}
        </Button>
        <Button variant="ghost" onClick={() => choose(minutes)}>
          <RotateCcwIcon data-icon="inline-start" />
          {t('datetime.reset')}
        </Button>
      </div>
      <p className="stopwatch__done" role="status">
        {finished ? t('datetime.timeUp') : '\u00A0'}
      </p>
    </div>
  )
}
