'use client'

import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, ZoomInIcon, ZoomOutIcon } from 'lucide-react'
import * as pdfjs from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useEffect, useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

// 解析在 Web Worker 中进行，大文件不会卡住界面。版本必须与主库一致，所以从同一个包里取
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3]

type Status = 'loading' | 'ready' | 'password' | 'error'

/**
 * PDF 预览（pdf.js）：翻页、跳页、缩放、下载。移动端浏览器大多不支持用 iframe 内嵌 PDF，所以自行渲染。
 *  - 100% 表示适应容器宽度；一次只渲染当前页，上百页的文件也不会占满内存
 *  - 每页的文字同步输出给读屏器（扫描件没有文字层，会明确告知）
 */
export function PdfViewer({ src, title, fileName }: { src: string; title: string; fileName?: string }) {
  const { t } = useI18n()
  const canvas = useRef<HTMLCanvasElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState<string | null>(null)
  const [zoom, setZoom] = useState(2)
  const [width, setWidth] = useState(0)
  const [text, setText] = useState('')
  const total = pdf?.numPages ?? 0

  useEffect(() => {
    let active = true
    const task = pdfjs.getDocument({ url: src })
    task.promise.then(
      (document) => {
        if (!active) return
        setPdf(document)
        setPage(1)
        setStatus('ready')
      },
      (error: unknown) => {
        if (active) setStatus((error as Error | null)?.name === 'PasswordException' ? 'password' : 'error')
      },
    )
    return () => {
      active = false
      setPdf(null)
      setStatus('loading')
      void task.destroy()
    }
  }, [src])

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => entry && setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!pdf || !width) return
    let active = true
    let cancel = () => {}
    const draw = async () => {
      const current = await pdf.getPage(page)
      const target = canvas.current
      if (!active || !target) return
      const base = current.getViewport({ scale: 1 })
      const scaled = current.getViewport({ scale: (width / base.width) * (ZOOMS[zoom] ?? 1) })
      // 高分屏按设备像素渲染才清晰；上限 2 倍，避免放大后的画布超出浏览器限制
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      target.width = Math.floor(scaled.width * ratio)
      target.height = Math.floor(scaled.height * ratio)
      target.style.width = `${Math.floor(scaled.width)}px`
      target.style.height = `${Math.floor(scaled.height)}px`
      const task = current.render({ canvas: target, viewport: scaled, transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0] })
      cancel = () => task.cancel()
      await task.promise
      const content = await current.getTextContent()
      if (active) setText(content.items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : '')).join('').trim())
    }
    draw().catch((error: unknown) => {
      // 快速翻页 / 缩放会取消上一次渲染，属正常情况
      if (active && (error as Error | null)?.name !== 'RenderingCancelledException') setStatus('error')
    })
    return () => {
      active = false
      cancel()
    }
  }, [pdf, page, zoom, width])

  const go = (next: number) => setPage(Math.min(total, Math.max(1, next)))
  const commitDraft = () => {
    const value = Number(draft)
    if (draft !== null && Number.isInteger(value) && value > 0) go(value)
    setDraft(null)
  }

  return (
    <section className="pdf" aria-label={title}>
      <div className="pdf__toolbar">
        <div className="pdf__group">
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('table.prev')} disabled={page <= 1} onClick={() => go(page - 1)}>
            <ChevronLeftIcon />
          </Button>
          <input
            className="pdf__page tabular"
            inputMode="numeric"
            aria-label={t('kit.pdf.page')}
            value={draft ?? String(page)}
            disabled={!total}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commitDraft}
            onKeyDown={(event) => event.key === 'Enter' && commitDraft()}
          />
          <span className="pdf__total tabular">/ {total || '–'}</span>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('table.next')} disabled={page >= total} onClick={() => go(page + 1)}>
            <ChevronRightIcon />
          </Button>
        </div>
        <div className="pdf__group">
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('adv.image.zoomOut')} disabled={!total || zoom === 0} onClick={() => setZoom(zoom - 1)}>
            <ZoomOutIcon />
          </Button>
          <span className="pdf__zoom tabular">{Math.round((ZOOMS[zoom] ?? 1) * 100)}%</span>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('adv.image.zoomIn')} disabled={!total || zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>
            <ZoomInIcon />
          </Button>
          <a href={src} download={fileName ?? true} className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })} aria-label={t('kit.pdf.download')} title={t('kit.pdf.download')}>
            <DownloadIcon />
          </a>
        </div>
      </div>
      <div ref={viewport} className="pdf__viewport" tabIndex={0} role="group" aria-label={t('kit.pdf.pageOf', { page, total })}>
        {status === 'loading' ? <Skeleton className="pdf__loading" /> : null}
        {status === 'error' || status === 'password' ? (
          <p role="alert" className="pdf__error">
            {t(status === 'password' ? 'kit.pdf.password' : 'kit.pdf.failed')}
          </p>
        ) : null}
        <canvas ref={canvas} className="pdf__canvas" hidden={status !== 'ready'} aria-hidden="true" />
        {status === 'ready' ? <p className="sr-only">{text || t('kit.pdf.noText')}</p> : null}
      </div>
    </section>
  )
}
