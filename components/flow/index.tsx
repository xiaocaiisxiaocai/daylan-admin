'use client'

import dynamic from 'next/dynamic'

import { Skeleton } from '@/components/ui/skeleton'

/** React Flow 体积较大且依赖浏览器 API：按需加载，仅客户端渲染 */
const loading = () => <Skeleton className="h-[28rem] w-full rounded-lg" />

export const FlowEditor = dynamic(() => import('./flow-editor').then((mod) => mod.FlowEditor), { ssr: false, loading })
export const OrgChart = dynamic(() => import('./org-chart').then((mod) => mod.OrgChart), { ssr: false, loading })

export type { FlowDefinition } from './flow-editor'
export type { OrgPerson } from './org-chart'
