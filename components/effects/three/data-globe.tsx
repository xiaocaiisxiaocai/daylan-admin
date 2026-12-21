'use client'

import { Line, OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { QuadraticBezierCurve3, Vector3, type Group } from 'three'

import { useMotionEnabled } from '@/hooks/use-motion'

import { EffectCanvas } from '../effect-canvas'
import { useThemeColors } from '../use-theme-colors'

const RADIUS = 2

export type GlobeCity = { name: string; lat: number; lng: number }
export type GlobeRoute = { from: string; to: string }

function toVector(lat: number, lng: number, radius = RADIUS) {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lng + 180) * Math.PI) / 180
  return new Vector3(-radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta))
}

/** 斐波那契球面均匀点阵：无需贴图即可得到「点状地球」的观感 */
function useSpherePoints(count: number) {
  return useMemo(() => {
    const array = new Float32Array(count * 3)
    const golden = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2
      const r = Math.sqrt(1 - y * y)
      const theta = golden * i
      array[i * 3] = Math.cos(theta) * r * RADIUS
      array[i * 3 + 1] = y * RADIUS
      array[i * 3 + 2] = Math.sin(theta) * r * RADIUS
    }
    return array
  }, [count])
}

function Arc({ from, to, color }: { from: Vector3; to: Vector3; color: string }) {
  const points = useMemo(() => {
    const mid = from.clone().add(to).multiplyScalar(0.5)
    const lift = 1 + from.distanceTo(to) * 0.28
    mid.normalize().multiplyScalar(RADIUS * lift)
    return new QuadraticBezierCurve3(from, mid, to).getPoints(48)
  }, [from, to])
  // 虚线偏移随时间推进，形成「数据流动」效果
  const line = useRef<{ material: { dashOffset: number } } | null>(null)
  useFrame((_, delta) => {
    if (line.current) line.current.material.dashOffset -= delta * 0.6
  })
  return (
    <Line
      ref={line as never}
      points={points}
      color={color}
      lineWidth={1.4}
      dashed
      dashSize={0.18}
      gapSize={0.1}
      transparent
      opacity={0.9}
    />
  )
}

function Globe({ cities, routes }: { cities: GlobeCity[]; routes: GlobeRoute[] }) {
  const colors = useThemeColors()
  const group = useRef<Group>(null)
  const dots = useSpherePoints(1800)
  const byName = useMemo(() => new Map(cities.map((city) => [city.name, toVector(city.lat, city.lng)])), [cities])

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.12
  })

  return (
    <group ref={group} rotation={[0.35, -1.9, 0]}>
      <mesh>
        <sphereGeometry args={[RADIUS * 0.985, 48, 48]} />
        <meshBasicMaterial color={colors.primary} transparent opacity={0.07} depthWrite={false} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dots, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.035} color={colors.primary} transparent opacity={0.5} sizeAttenuation />
      </points>
      {cities.map((city) => {
        const position = byName.get(city.name)
        return position ? (
          <mesh key={city.name} position={position}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshBasicMaterial color={colors.warning} />
          </mesh>
        ) : null
      })}
      {routes.map((route) => {
        const from = byName.get(route.from)
        const to = byName.get(route.to)
        return from && to ? <Arc key={`${route.from}-${route.to}`} from={from} to={to} color={colors.chart2} /> : null
      })}
    </group>
  )
}

export default function DataGlobe({
  label,
  cities,
  routes,
  className,
}: {
  label: string
  cities: GlobeCity[]
  routes: GlobeRoute[]
  className?: string
}) {
  const motion = useMotionEnabled()
  return (
    <EffectCanvas label={label} className={className} camera={{ position: [0, 0, 6.2], fov: 45 }}>
      <Globe cities={cities} routes={routes} />
      <OrbitControls enablePan={false} enableZoom={false} autoRotate={false} enableDamping={motion} rotateSpeed={0.5} />
    </EffectCanvas>
  )
}
