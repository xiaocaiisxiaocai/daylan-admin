'use client'

import { Canvas, type CanvasProps } from '@react-three/fiber'
import { useEffect, useState, useSyncExternalStore } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { useInView } from '@/hooks/use-in-view'
import { useMotionEnabled } from '@/hooks/use-motion'
import { cn } from '@/lib/utils'

let webglSupport: boolean | undefined

function detectWebGL() {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement('canvas')
      webglSupport = Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
    } catch {
      webglSupport = false
    }
  }
  return webglSupport
}

const noop = () => () => {}

/**
 * 3D 画布容器：所有 three.js 特效共用。
 * - 首次进入视口才创建 WebGL 上下文（首屏不为离屏特效付出 GPU / 内存成本）
 * - 离开视口或关闭动效时切换为按需渲染（frameloop="demand"），不再逐帧耗电
 * - 设备不支持 WebGL 时显示静态说明，而不是空白或报错
 * - 像素比上限 1.75，高分屏手机上避免过度渲染
 */
export function EffectCanvas({
  label,
  className,
  camera,
  children,
}: {
  /** 画布的文字说明，供读屏器使用 */
  label: string
  className?: string
  camera?: CanvasProps['camera']
  children: React.ReactNode
}) {
  const { t } = useI18n()
  const [ref, inView] = useInView<HTMLDivElement>({ once: false, threshold: 0, rootMargin: '120px' })
  const motion = useMotionEnabled()
  const supported = useSyncExternalStore(noop, detectWebGL, () => undefined)
  const [activated, setActivated] = useState(false)

  useEffect(() => {
    if (inView) setActivated(true)
  }, [inView])

  return (
    <div ref={ref} className={cn('effect-canvas', className)} role="img" aria-label={label}>
      {supported === false ? (
        <p className="effect-canvas__fallback">{t('effects.noWebgl')}</p>
      ) : activated ? (
        <Canvas
          frameloop={inView && motion ? 'always' : 'demand'}
          dpr={[1, 1.75]}
          camera={camera ?? { position: [0, 0, 6], fov: 45 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
          aria-hidden="true"
        >
          {children}
        </Canvas>
      ) : (
        <div className="effect-canvas__placeholder" aria-hidden="true" />
      )}
    </div>
  )
}
