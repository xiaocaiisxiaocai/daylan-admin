'use client'

import { RotateCcwIcon, RotateCwIcon, ZoomInIcon, ZoomOutIcon } from 'lucide-react'
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { clampOffset, coverScale, cropRect, outputSize, rotatedSize, type Point, type Rotation, type Size } from '@/lib/media/crop'

export type ImageCropperHandle = {
  /** 导出裁剪结果。图片未加载完成时返回 null */
  toBlob: (options?: { type?: 'image/png' | 'image/jpeg' | 'image/webp'; quality?: number; maxSide?: number }) => Promise<Blob | null>
}

const MAX_ZOOM = 4
const KEY_STEP = 10

/**
 * 图片裁剪：裁剪框固定比例，拖动图片选择区域，滑块缩放，90° 旋转。
 *  - 键盘：聚焦画面后方向键平移、+ / - 缩放；不依赖拖拽
 *  - 图片始终盖满裁剪框，导出不会有空白边；导出不放大原图，最长边默认 1024px
 *  - 全程在浏览器内完成。跨域图片需对方开放 CORS，否则浏览器禁止导出（toBlob 会抛出 SecurityError）
 */
export function ImageCropper({
  src,
  alt,
  aspect = 1,
  round = false,
  ref,
}: {
  src: string
  alt: string
  /** 宽 / 高 */
  aspect?: number
  /** 以圆形蒙版显示（头像）；导出仍是方形，由展示处裁圆 */
  round?: boolean
  ref?: Ref<ImageCropperHandle>
}) {
  const { t } = useI18n()
  const stage = useRef<HTMLDivElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const drag = useRef<{ pointer: Point; offset: Point } | null>(null)
  const [frame, setFrame] = useState<Size | null>(null)
  const [natural, setNatural] = useState<Size | null>(null)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState<Rotation>(0)
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 })

  // 换图后重置。渲染期间比较上一次的值，不经过 effect，避免先闪一帧旧状态
  const [loadedSrc, setLoadedSrc] = useState(src)
  if (loadedSrc !== src) {
    setLoadedSrc(src)
    setNatural(null)
    setFailed(false)
    setZoom(1)
    setRotation(0)
    setOffset({ x: 0, y: 0 })
  }

  useEffect(() => {
    const element = stage.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setFrame({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // 图片可能在 hydration 之前就已加载完，此时 onLoad 不会再触发
  useEffect(() => {
    const element = image.current
    if (element?.complete && element.naturalWidth) setNatural({ width: element.naturalWidth, height: element.naturalHeight })
  }, [src])

  const ready = natural && frame && frame.width > 0
  const safe = ready ? clampOffset(offset, natural, frame, zoom, rotation) : offset
  const move = (next: Point, nextZoom = zoom) => ready && setOffset(clampOffset(next, natural, frame, nextZoom, rotation))
  const zoomTo = (value: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(1, Number(value.toFixed(2))))
    // 以裁剪框中心为基准缩放：位移同比放大，画面中心保持不动
    move({ x: (safe.x * next) / zoom, y: (safe.y * next) / zoom }, next)
    setZoom(next)
  }
  const rotate = (delta: 90 | -90) => {
    setRotation(((rotation + delta + 360) % 360) as Rotation)
    setOffset(delta === 90 ? { x: -safe.y, y: safe.x } : { x: safe.y, y: -safe.x })
  }

  useImperativeHandle(ref, () => ({
    async toBlob({ type = 'image/png', quality = 0.92, maxSide = 1024 } = {}) {
      if (!natural || !frame || !image.current) return null
      const rect = cropRect(natural, frame, zoom, rotation, safe)
      const out = outputSize(rect, maxSide)
      const size = rotatedSize(natural, rotation)
      const canvas = document.createElement('canvas')
      canvas.width = out.width
      canvas.height = out.height
      const context = canvas.getContext('2d')
      if (!context) return null
      const scale = out.width / rect.width
      context.imageSmoothingQuality = 'high'
      if (type === 'image/jpeg') {
        // JPEG 没有透明通道，透明区域默认会变黑
        context.fillStyle = '#fff'
        context.fillRect(0, 0, out.width, out.height)
      }
      context.scale(scale, scale)
      context.translate(size.width / 2 - rect.x, size.height / 2 - rect.y)
      context.rotate((rotation * Math.PI) / 180)
      context.drawImage(image.current, -natural.width / 2, -natural.height / 2)
      return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
    },
  }))

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? KEY_STEP * 5 : KEY_STEP
    // 方向键移动的是「裁剪框看向哪里」，所以图片向相反方向移动
    const delta: Record<string, Point> = { ArrowLeft: { x: step, y: 0 }, ArrowRight: { x: -step, y: 0 }, ArrowUp: { x: 0, y: step }, ArrowDown: { x: 0, y: -step } }
    const by = delta[event.key]
    if (by) move({ x: safe.x + by.x, y: safe.y + by.y })
    else if (event.key === '+' || event.key === '=') zoomTo(zoom + 0.1)
    else if (event.key === '-') zoomTo(zoom - 0.1)
    else return
    event.preventDefault()
  }

  const scale = ready ? coverScale(natural, frame, rotation) * zoom : 1

  return (
    <div className="cropper">
      <div
        ref={stage}
        className="cropper__stage"
        style={{ aspectRatio: aspect }}
        role="group"
        tabIndex={0}
        aria-label={t('kit.cropper.stage', { alt })}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { pointer: { x: event.clientX, y: event.clientY }, offset: safe }
        }}
        onPointerMove={(event) => {
          const from = drag.current
          if (from) move({ x: from.offset.x + event.clientX - from.pointer.x, y: from.offset.y + event.clientY - from.pointer.y })
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        {/* 需要拿到原始像素绘制到 canvas，next/image 的优化与占位逻辑在这里只会碍事 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={image}
          src={src}
          alt=""
          draggable={false}
          // blob: / data: 与同源地址不受影响；跨域图片必须以 CORS 方式加载才能导出
          crossOrigin="anonymous"
          className="cropper__image"
          data-ready={Boolean(ready) || undefined}
          style={
            natural
              ? { width: natural.width, height: natural.height, transform: `translate(-50%, -50%) translate(${safe.x}px, ${safe.y}px) rotate(${rotation}deg) scale(${scale})` }
              : undefined
          }
          onLoad={(event) => setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
          onError={() => setFailed(true)}
        />
        <span className="cropper__mask" data-round={round || undefined} aria-hidden="true" />
        {failed ? (
          <p role="alert" className="cropper__error">
            {t('kit.cropper.failed')}
          </p>
        ) : null}
      </div>
      <div className="cropper__controls">
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t('adv.image.zoomOut')} disabled={!ready || zoom <= 1} onClick={() => zoomTo(zoom - 0.2)}>
          <ZoomOutIcon />
        </Button>
        <input
          type="range"
          className="range-input"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          disabled={!ready}
          aria-label={t('kit.cropper.zoom')}
          aria-valuetext={`${Math.round(zoom * 100)}%`}
          onChange={(event) => zoomTo(Number(event.target.value))}
        />
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t('adv.image.zoomIn')} disabled={!ready || zoom >= MAX_ZOOM} onClick={() => zoomTo(zoom + 0.2)}>
          <ZoomInIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t('kit.cropper.rotateLeft')} disabled={!ready} onClick={() => rotate(-90)}>
          <RotateCcwIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t('kit.cropper.rotateRight')} disabled={!ready} onClick={() => rotate(90)}>
          <RotateCwIcon />
        </Button>
      </div>
    </div>
  )
}
