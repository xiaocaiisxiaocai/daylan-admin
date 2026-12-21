'use client'

import dynamic from 'next/dynamic'

/**
 * 3D 特效统一出口：three.js + R3F 体积较大（约 600KB），一律按需懒加载、仅在客户端渲染。
 * 页面引用这里的组件即可，不会把 three 打进首屏 bundle。
 */
const placeholder = () => <div className="effect-canvas effect-canvas__placeholder" aria-hidden="true" />

export const ParticleField = dynamic(() => import('./particle-field'), { ssr: false, loading: placeholder })
export const DataGlobe = dynamic(() => import('./data-globe'), { ssr: false, loading: placeholder })
export const BarChart3D = dynamic(() => import('./bar-chart-3d'), { ssr: false, loading: placeholder })
export const ModelViewer = dynamic(() => import('./model-viewer'), { ssr: false, loading: placeholder })

export type { GlobeCity, GlobeRoute } from './data-globe'
export type { Bar3DDatum } from './bar-chart-3d'
export type { ModelFinish, ModelShape } from './model-viewer'
