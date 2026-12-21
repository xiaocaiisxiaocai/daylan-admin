'use client'

import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CanvasTexture, type Group, type Points } from 'three'

import { EffectCanvas } from '../effect-canvas'
import { useThemeColors } from '../use-theme-colors'

const COLS = 90
const ROWS = 56
const SPACING = 0.28

/**
 * 粒子波浪：网格点阵按两组正弦叠加起伏，随指针轻微视差。
 * 每帧只更新一个 Float32Array 的 y 分量（约 2.5k 个点），移动端也能稳定 60fps。
 */
function Wave({ color }: { color: string }) {
  const points = useRef<Points>(null)
  const group = useRef<Group>(null)

  const positions = useMemo(() => {
    const array = new Float32Array(COLS * ROWS * 3)
    for (let x = 0; x < COLS; x++) {
      for (let z = 0; z < ROWS; z++) {
        const i = (x * ROWS + z) * 3
        array[i] = (x - COLS / 2) * SPACING
        array[i + 2] = (z - ROWS / 2) * SPACING
      }
    }
    return array
  }, [])

  useFrame(({ clock, pointer }) => {
    const time = clock.elapsedTime
    const attribute = points.current?.geometry.attributes.position
    if (!attribute) return
    const array = attribute.array as Float32Array
    for (let i = 0; i < array.length; i += 3) {
      const x = array[i] ?? 0
      const z = array[i + 2] ?? 0
      array[i + 1] = Math.sin(x * 0.45 + time * 0.9) * 0.55 + Math.cos(z * 0.5 + time * 0.7) * 0.45
    }
    attribute.needsUpdate = true
    if (group.current) {
      group.current.rotation.y += (pointer.x * 0.25 - group.current.rotation.y) * 0.05
      group.current.rotation.x += (pointer.y * 0.06 - group.current.rotation.x) * 0.05
    }
  })

  // 圆形粒子贴图：运行时用 Canvas 生成，无需外部资源；默认的方形点在近处会显得生硬
  const sprite = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      gradient.addColorStop(0, 'rgba(255,255,255,1)')
      gradient.addColorStop(0.55, 'rgba(255,255,255,0.9)')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 64, 64)
    }
    return new CanvasTexture(canvas)
  }, [])

  // 整片点阵放在相机前方（z 向后偏移约半个场深），避免最近一排贴近镜头被放大成大圆点
  return (
    <group ref={group} position={[0, -1, -4]}>
      <points ref={points}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.085}
          map={sprite}
          alphaTest={0.05}
          color={color}
          sizeAttenuation
          transparent
          opacity={0.9}
          depthWrite={false}
        />
      </points>
    </group>
  )
}

export default function ParticleField({ label, className }: { label: string; className?: string }) {
  const colors = useThemeColors()
  return (
    <EffectCanvas label={label} className={className} camera={{ position: [0, 4.5, 6], fov: 50 }}>
      <fog attach="fog" args={[colors.card, 7, 19]} />
      <Wave color={colors.primary} />
    </EffectCanvas>
  )
}
