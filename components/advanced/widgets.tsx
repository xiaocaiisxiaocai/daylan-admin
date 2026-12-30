'use client'

import { ArrowUpIcon, MegaphoneIcon, XIcon } from 'lucide-react'
import { useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * 公告跑马灯：内容超出时循环滚动，悬停 / 聚焦暂停；减弱动效时改为静态单行截断。
 * 读屏器只读一份内容（滚动用的复制份 aria-hidden）。
 */
export function Marquee({ items, onClose }: { items: string[]; onClose?: () => void }) {
  const { t } = useI18n()
  return (
    <div className="marquee" role="region" aria-label={items[0]}>
      <MegaphoneIcon className="marquee__icon" aria-hidden="true" />
      <div className="marquee__viewport" tabIndex={0}>
        <div className="marquee__track">
          <ul className="marquee__group">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <ul className="marquee__group" aria-hidden="true">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
      {onClose ? (
        <Button variant="ghost" size="icon-xs" aria-label={t('adv.marquee.close')} onClick={onClose}>
          <XIcon />
        </Button>
      ) : null}
    </div>
  )
}

function subscribeScroll(callback: () => void) {
  window.addEventListener('scroll', callback, { passive: true })
  return () => window.removeEventListener('scroll', callback)
}

/** 回到顶部：页面滚动超过一屏后出现；位置避开移动端安全区 */
export function BackToTop({ threshold = 600 }: { threshold?: number }) {
  const { t } = useI18n()
  const visible = useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > threshold,
    () => false,
  )
  return (
    <Button
      variant="outline"
      size="icon"
      className="back-to-top"
      data-visible={visible || undefined}
      aria-label={t('adv.backToTop')}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible || undefined}
      onClick={() => {
        const reduced = document.documentElement.dataset.motion === 'reduced'
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
        document.getElementById('main-content')?.focus({ preventScroll: true })
      }}
    >
      <ArrowUpIcon />
    </Button>
  )
}

/** 倒计时：每秒刷新，结束后显示完成文案并回调 onFinish（每个 target 只回调一次） */
export function Countdown({ target, onFinish }: { target: Date | string | number; onFinish?: () => void }) {
  const { t } = useI18n()
  const end = useMemo(() => new Date(target).getTime(), [target])
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const remaining = now === null ? null : Math.max(0, end - now)
  const finished = remaining === 0
  // onFinish 不能进依赖：调用方常传内联函数，回调里一更新状态就会换新函数，从而无限触发
  const notifyFinish = useEffectEvent(() => onFinish?.())
  useEffect(() => {
    if (finished) notifyFinish()
  }, [finished, end])

  if (finished) return <p className="countdown__done">{t('adv.countdown.finished')}</p>

  const parts = [
    { value: remaining === null ? null : Math.floor(remaining / 86_400_000), unit: t('adv.countdown.days') },
    { value: remaining === null ? null : Math.floor(remaining / 3_600_000) % 24, unit: t('adv.countdown.hours') },
    { value: remaining === null ? null : Math.floor(remaining / 60_000) % 60, unit: t('adv.countdown.minutes') },
    { value: remaining === null ? null : Math.floor(remaining / 1000) % 60, unit: t('adv.countdown.seconds') },
  ]

  return (
    <div className="countdown" role="timer" aria-label={t('adv.countdown.title')}>
      {parts.map((part) => (
        <span key={part.unit} className="countdown__part">
          <span className="countdown__value tabular">{part.value === null ? '--' : String(part.value).padStart(2, '0')}</span>
          <span className="countdown__unit">{part.unit}</span>
        </span>
      ))}
    </div>
  )
}

/**
 * 水印：Canvas 绘制旋转文字并平铺为遮罩层，pointer-events: none 不影响操作。
 * Canvas 只决定形状与透明度，颜色由 CSS 的前景色变量提供，切换明暗主题时自动跟随、无需重绘。
 */
export function Watermark({ text, className, children }: { text: string; className?: string; children: React.ReactNode }) {
  const [image, setImage] = useState<string | null>(null)

  useEffect(() => {
    const canvas = document.createElement('canvas')
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = 240 * ratio
    canvas.height = 150 * ratio
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(ratio, ratio)
    ctx.translate(120, 75)
    ctx.rotate((-20 * Math.PI) / 180)
    ctx.font = `14px ${getComputedStyle(document.body).fontFamily}`
    ctx.fillStyle = '#000'
    ctx.globalAlpha = 0.09
    ctx.textAlign = 'center'
    ctx.fillText(text, 0, 0)
    setImage(canvas.toDataURL())
  }, [text])

  return (
    <div className={cn('watermark', className)}>
      {children}
      <div
        className="watermark__layer"
        aria-hidden="true"
        data-ready={image ? true : undefined}
        style={image ? ({ '--watermark': `url(${image})` } as React.CSSProperties) : undefined}
      />
    </div>
  )
}
