'use client'

import { ChevronLeftIcon, ChevronRightIcon, RotateCcwIcon, RotateCwIcon, ZoomInIcon, ZoomOutIcon } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

export type PreviewImage = { src: string; alt: string }

const ZOOM_STEPS = [0.5, 0.75, 1, 1.5, 2, 3]

/**
 * 图片预览：缩略图网格，点击打开大图查看器。
 * 查看器支持缩放、旋转、左右切换；键盘 ← → 切换、+ - 缩放、Esc 关闭。
 */
export function ImagePreview({ images }: { images: PreviewImage[] }) {
  const { t } = useI18n()
  const [index, setIndex] = useState<number | null>(null)
  const [zoom, setZoom] = useState(2)
  const [rotation, setRotation] = useState(0)
  const current = index === null ? null : images[index]

  const open = (next: number) => {
    setIndex(next)
    setZoom(2)
    setRotation(0)
  }
  const go = (offset: number) => {
    if (index === null) return
    open((index + offset + images.length) % images.length)
  }
  const zoomBy = (offset: number) => setZoom((value) => Math.min(ZOOM_STEPS.length - 1, Math.max(0, value + offset)))

  return (
    <>
      <ul className="image-preview">
        {images.map((image, i) => (
          <li key={image.src}>
            <button
              type="button"
              className="image-preview__thumb motion-lift"
              aria-label={t('adv.image.open', { alt: image.alt })}
              onClick={() => open(i)}
            >
              <Image src={image.src} alt="" fill sizes="(min-width: 1024px) 20vw, 45vw" className="image-preview__img" />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={current !== null} onOpenChange={(next) => !next && setIndex(null)}>
        <DialogContent
          className="image-viewer"
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') go(1)
            else if (event.key === 'ArrowLeft') go(-1)
            else if (event.key === '+' || event.key === '=') zoomBy(1)
            else if (event.key === '-') zoomBy(-1)
          }}
        >
          <DialogTitle className="image-viewer__title">{current?.alt}</DialogTitle>
          <div className="image-viewer__stage">
            {current ? (
              <div
                className="image-viewer__canvas"
                style={{ transform: `scale(${ZOOM_STEPS[zoom]}) rotate(${rotation}deg)` }}
              >
                <Image src={current.src} alt={current.alt} fill sizes="90vw" className="image-viewer__img" />
              </div>
            ) : null}
          </div>
          <div className="image-viewer__toolbar" role="toolbar" aria-label={current?.alt}>
            <Button variant="ghost" size="icon-sm" aria-label={t('adv.image.prev')} onClick={() => go(-1)}>
              <ChevronLeftIcon />
            </Button>
            <span className="image-viewer__counter tabular" aria-live="polite">
              {t('adv.image.counter', { current: (index ?? 0) + 1, total: images.length })}
            </span>
            <Button variant="ghost" size="icon-sm" aria-label={t('adv.image.next')} onClick={() => go(1)}>
              <ChevronRightIcon />
            </Button>
            <span className="image-viewer__divider" aria-hidden="true" />
            <Button variant="ghost" size="icon-sm" aria-label={t('adv.image.zoomOut')} disabled={zoom === 0} onClick={() => zoomBy(-1)}>
              <ZoomOutIcon />
            </Button>
            <span className="image-viewer__zoom tabular">{Math.round((ZOOM_STEPS[zoom] ?? 1) * 100)}%</span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('adv.image.zoomIn')}
              disabled={zoom === ZOOM_STEPS.length - 1}
              onClick={() => zoomBy(1)}
            >
              <ZoomInIcon />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={t('adv.image.rotate')} onClick={() => setRotation((r) => r + 90)}>
              <RotateCwIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('adv.image.reset')}
              onClick={() => {
                setZoom(2)
                setRotation(0)
              }}
            >
              <RotateCcwIcon />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
