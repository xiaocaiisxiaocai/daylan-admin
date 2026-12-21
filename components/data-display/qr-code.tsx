'use client'

import { DownloadIcon } from 'lucide-react'
import { QRCodeCanvas } from 'qrcode.react'
import { useRef } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'

/**
 * 二维码：始终黑码白底，不跟随主题。
 * 扫码识别依赖足够的明暗对比，深色主题下反色或低对比的二维码很多设备扫不出来，
 * 所以这里是刻意写死的颜色，并保留 4 格留白（quiet zone）。
 */
export function QRCode({
  value,
  size = 160,
  label,
  downloadName = 'qrcode',
}: {
  value: string
  size?: number
  /** 二维码内容的文字说明（读屏器无法读二维码本身） */
  label: string
  downloadName?: string
}) {
  const { t } = useI18n()
  const wrapper = useRef<HTMLDivElement>(null)

  const download = () => {
    const canvas = wrapper.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `${downloadName}.png`
    link.click()
  }

  return (
    <figure className="qr">
      <div ref={wrapper} className="qr__frame">
        <QRCodeCanvas value={value} size={size} level="M" marginSize={4} bgColor="#ffffff" fgColor="#000000" role="img" aria-label={label} />
      </div>
      <figcaption className="qr__caption">
        <span className="qr__label" title={label}>
          {label}
        </span>
        <Button variant="outline" size="sm" onClick={download}>
          <DownloadIcon data-icon="inline-start" />
          {t('extras.qr.download')}
        </Button>
      </figcaption>
    </figure>
  )
}
