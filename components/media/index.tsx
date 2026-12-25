'use client'

import dynamic from 'next/dynamic'

import { Skeleton } from '@/components/ui/skeleton'

export { ImageCropper, type ImageCropperHandle } from './image-cropper'
export { AudioPlayer, VideoPlayer, type CaptionTrack } from './media-player'
export { SignaturePad, type SignaturePadHandle } from './signature-pad'

/** pdf.js 体积较大且依赖浏览器 API（Worker、DOMMatrix）：按需加载，不进入首屏，也不在服务端执行 */
export const PdfViewer = dynamic(() => import('./pdf-viewer').then((mod) => mod.PdfViewer), {
  ssr: false,
  loading: () => <Skeleton className="h-[32rem] w-full rounded-lg" />,
})
