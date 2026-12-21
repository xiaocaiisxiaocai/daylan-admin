'use client'

import { Html, OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import { Color, type BoxGeometry, type Mesh, type MeshStandardMaterial } from 'three'

import { EffectCanvas } from '../effect-canvas'
import { useThemeColors } from '../use-theme-colors'

export type Bar3DDatum = { row: string; col: string; value: number }

const GAP = 0.9
const MAX_HEIGHT = 2.4

function Bar({
  datum,
  x,
  z,
  max,
  color,
  highlight,
  format,
  onHover,
  active,
}: {
  datum: Bar3DDatum
  x: number
  z: number
  max: number
  color: string
  highlight: string
  format: (value: number) => string
  onHover: (key: string | null) => void
  active: boolean
}) {
  const mesh = useRef<Mesh<BoxGeometry, MeshStandardMaterial>>(null)
  const target = Math.max(0.05, (datum.value / max) * MAX_HEIGHT)
  const base = new Color(color)
  const hot = new Color(highlight)

  // 高度从 0 缓动生长到目标值；数据变化时同样平滑过渡
  useFrame((_, delta) => {
    const node = mesh.current
    if (!node) return
    const next = node.scale.y + (target - node.scale.y) * Math.min(1, delta * 6)
    node.scale.y = next
    node.position.y = next / 2
    node.material.color.lerp(active ? hot : base, Math.min(1, delta * 10))
  })

  const key = `${datum.row}-${datum.col}`
  return (
    <mesh
      ref={mesh}
      position={[x, 0, z]}
      scale={[1, 0.001, 1]}
      onPointerOver={(event) => {
        event.stopPropagation()
        onHover(key)
      }}
      onPointerOut={() => onHover(null)}
    >
      <boxGeometry args={[0.6, 1, 0.6]} />
      <meshStandardMaterial color={color} roughness={0.45} metalness={0.1} />
      {active ? (
        <Html position={[0, 0.5, 0]} center distanceFactor={8} className="effect-tooltip">
          <span className="effect-tooltip__label">
            {datum.row} · {datum.col}
          </span>
          <span className="effect-tooltip__value">{format(datum.value)}</span>
        </Html>
      ) : null}
    </mesh>
  )
}

export default function BarChart3D({
  label,
  data,
  format = (value) => String(value),
  className,
}: {
  label: string
  data: Bar3DDatum[]
  format?: (value: number) => string
  className?: string
}) {
  const colors = useThemeColors()
  const [hovered, setHovered] = useState<string | null>(null)
  const rows = [...new Set(data.map((d) => d.row))]
  const cols = [...new Set(data.map((d) => d.col))]
  const max = Math.max(1, ...data.map((d) => d.value))
  const offsetX = ((cols.length - 1) * GAP) / 2
  const offsetZ = ((rows.length - 1) * GAP) / 2
  // 按数值着色（浅 → 深），颜色本身就编码了大小，比按行着色更易读
  const low = new Color(colors.chart3)
  const high = new Color(colors.chart1)
  const heat = (ratio: number) => `#${low.clone().lerp(high, Math.min(1, Math.max(0, ratio))).getHexString()}`

  return (
    <EffectCanvas label={label} className={className} camera={{ position: [7.5, 6.5, 8.5], fov: 36 }}>
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 8, 5]} intensity={1.4} />
      <directionalLight position={[-6, 3, -4]} intensity={0.4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
        <planeGeometry args={[cols.length * GAP + 0.8, rows.length * GAP + 0.8]} />
        <meshStandardMaterial color={colors.border} />
      </mesh>
      {data.map((datum) => {
        const key = `${datum.row}-${datum.col}`
        return (
          <Bar
            key={key}
            datum={datum}
            x={cols.indexOf(datum.col) * GAP - offsetX}
            z={rows.indexOf(datum.row) * GAP - offsetZ}
            max={max}
            color={heat(datum.value / max)}
            highlight={colors.warning}
            format={format}
            onHover={setHovered}
            active={hovered === key}
          />
        )
      })}
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        minPolarAngle={0.5}
        maxPolarAngle={1.25}
        target={[0, 0.6, 0]}
      />
    </EffectCanvas>
  )
}
