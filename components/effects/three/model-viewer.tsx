'use client'

import { ContactShadows, Float, OrbitControls } from '@react-three/drei'

import { useMotionEnabled } from '@/hooks/use-motion'

import { EffectCanvas } from '../effect-canvas'
import { useThemeColors } from '../use-theme-colors'

export type ModelShape = 'knot' | 'icosahedron' | 'torus'
export type ModelFinish = 'glossy' | 'matte' | 'wireframe'

/**
 * 产品 / 模型展示：程序化几何体 + 物理材质 + 接触阴影，可拖拽旋转。
 * 只使用本地灯光，不加载外部 HDR，离线和内网环境同样可用。
 * 接入真实模型时，把 <Shape> 替换为 drei 的 useGLTF(url) 返回的场景即可。
 */
function Shape({ shape, finish, color }: { shape: ModelShape; finish: ModelFinish; color: string }) {
  return (
    <mesh castShadow>
      {shape === 'knot' ? <torusKnotGeometry args={[0.85, 0.28, 220, 32]} /> : null}
      {shape === 'icosahedron' ? <icosahedronGeometry args={[1.15, 1]} /> : null}
      {shape === 'torus' ? <torusGeometry args={[0.95, 0.36, 48, 120]} /> : null}
      <meshPhysicalMaterial
        color={color}
        wireframe={finish === 'wireframe'}
        roughness={finish === 'matte' ? 0.85 : 0.18}
        metalness={finish === 'glossy' ? 0.35 : 0}
        clearcoat={finish === 'glossy' ? 1 : 0}
        clearcoatRoughness={0.15}
        flatShading={shape === 'icosahedron'}
      />
    </mesh>
  )
}

export default function ModelViewer({
  label,
  shape = 'knot',
  finish = 'glossy',
  className,
}: {
  label: string
  shape?: ModelShape
  finish?: ModelFinish
  className?: string
}) {
  const colors = useThemeColors()
  const motion = useMotionEnabled()
  return (
    <EffectCanvas label={label} className={className} camera={{ position: [0, 0.6, 4.6], fov: 40 }}>
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} />
      <directionalLight position={[-4, 2, -3]} intensity={0.7} color={colors.chart2} />
      <pointLight position={[0, -2, 3]} intensity={0.6} />
      <Float speed={motion ? 1.6 : 0} rotationIntensity={0.5} floatIntensity={0.6}>
        <Shape shape={shape} finish={finish} color={colors.primary} />
      </Float>
      <ContactShadows position={[0, -1.45, 0]} opacity={0.35} scale={6} blur={2.4} far={3} />
      <OrbitControls enablePan={false} enableZoom={false} autoRotate={motion} autoRotateSpeed={1.2} />
    </EffectCanvas>
  )
}
