'use client'

import { useEffect, useRef, useState } from 'react'

import { AudioPlayer, ImageCropper, PdfViewer, SignaturePad, VideoPlayer, type ImageCropperHandle, type SignaturePadHandle } from '@/components/media'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { toastError } from '@/lib/toast'

import { DemoBlock, DemoGrid } from './demo-block'
import { MountWhenVisible } from './mount-when-visible'

/** 对象地址会一直占用内存，替换或卸载时必须释放 */
function useObjectUrl() {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  return [url, (blob: Blob | null) => setUrl(blob ? URL.createObjectURL(blob) : null)] as const
}

function CropperDemo() {
  const { t } = useI18n()
  const cropper = useRef<ImageCropperHandle>(null)
  const picker = useRef<HTMLInputElement>(null)
  const [source, setSource] = useObjectUrl()
  const [result, setResult] = useObjectUrl()

  const crop = async () => {
    try {
      setResult((await cropper.current?.toBlob({ maxSide: 512 })) ?? null)
    } catch {
      toastError(t('kit.demo.cropBlocked'))
    }
  }

  return (
    <DemoBlock title="ImageCropper" layout="stack" code="<ImageCropper ref={cropper} src alt aspect={1} round />">
      <ImageCropper ref={cropper} src={source ?? '/images/gallery-meeting.webp'} alt={t('kit.demo.cropAlt')} round />
      <div className="demo__toolbar">
        <input
          ref={picker}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) setSource(file)
            // 清空后再次选择同一文件也能触发
            event.target.value = ''
          }}
        />
        <Button variant="outline" size="sm" onClick={() => picker.current?.click()}>
          {t('kit.demo.cropPick')}
        </Button>
        <Button size="sm" onClick={crop}>
          {t('kit.demo.cropExport')}
        </Button>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- 本地 blob 地址，next/image 无法处理 */}
      {result ? <img src={result} alt={t('kit.demo.cropResult')} className="demo__crop-result" /> : null}
    </DemoBlock>
  )
}

function SignatureDemo() {
  const { t } = useI18n()
  const pad = useRef<SignaturePadHandle>(null)
  const [empty, setEmpty] = useState(true)
  const [result, setResult] = useObjectUrl()

  return (
    <DemoBlock title="SignaturePad" layout="stack" code="<SignaturePad ref={pad} label onChange />">
      <SignaturePad ref={pad} label={t('kit.demo.signLabel')} onChange={setEmpty} />
      <div className="demo__toolbar">
        <Button size="sm" disabled={empty} onClick={async () => setResult((await pad.current?.toBlob()) ?? null)}>
          {t('kit.demo.signExport')}
        </Button>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- 本地 blob 地址，next/image 无法处理 */}
      {result ? <img src={result} alt={t('kit.demo.signResult')} className="demo__sign-result" /> : null}
    </DemoBlock>
  )
}

export function MediaDemos() {
  const { t, locale } = useI18n()
  return (
    <div className="showcase-stack">
      <DemoGrid>
        <CropperDemo />
        <SignatureDemo />
      </DemoGrid>

      <DemoGrid>
        <DemoBlock title="VideoPlayer" layout="stack" code="<VideoPlayer src title captions={{ src, srcLang, label }} />">
          <VideoPlayer
            key={locale}
            src="/media/sample.webm"
            title={t('kit.demo.videoTitle')}
            captions={{ src: `/media/sample.${locale}.vtt`, srcLang: locale, label: t('kit.demo.captionsLabel') }}
          />
          <p className="demo__hint">{t('kit.demo.playerHint')}</p>
        </DemoBlock>
        <DemoBlock title="AudioPlayer" layout="stack" code="<AudioPlayer src title description />">
          <AudioPlayer src="/media/sample.mp3" title={t('kit.demo.audioTitle')} description={t('kit.demo.audioDesc')} />
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="PdfViewer" layout="stack" wide code="<PdfViewer src title fileName />">
        <MountWhenVisible className="min-h-[32rem] w-full">
          <PdfViewer src="/media/sample.pdf" title={t('kit.demo.pdfTitle')} fileName="sample.pdf" />
        </MountWhenVisible>
      </DemoBlock>
    </div>
  )
}
