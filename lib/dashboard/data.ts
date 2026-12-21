/**
 * 仪表盘示例数据。
 * 使用确定性算法生成，保证服务端与客户端渲染一致（避免 hydration 不匹配）。
 * 接入真实接口时，替换为 SWR 请求即可，组件签名不变。
 */

export const DASHBOARD_RANGES = ['d7', 'd30', 'd90'] as const
export type DashboardRange = (typeof DASHBOARD_RANGES)[number]

const RANGE_DAYS: Record<DashboardRange, number> = { d7: 7, d30: 30, d90: 90 }

export type TrendPoint = { date: string; revenue: number; orders: number }

const BASE_DATE = Date.UTC(2026, 9, 12)
const DAY = 24 * 60 * 60 * 1000

export function getTrendSeries(range: DashboardRange): TrendPoint[] {
  const days = RANGE_DAYS[range]
  return Array.from({ length: days }, (_, index) => {
    const offset = days - 1 - index
    const wave = Math.sin(index / 3.2) * 0.18 + Math.cos(index / 7.5) * 0.12
    const weekday = new Date(BASE_DATE - offset * DAY).getUTCDay()
    const weekend = weekday === 0 || weekday === 6 ? -0.14 : 0
    const growth = index / days / 6
    const revenue = Math.round(42000 * (1 + wave + weekend + growth))
    return {
      date: new Date(BASE_DATE - offset * DAY).toISOString().slice(0, 10),
      revenue,
      orders: Math.round(revenue / 186),
    }
  })
}

export const CHANNELS = ['direct', 'search', 'social', 'referral'] as const
export type Channel = (typeof CHANNELS)[number]

export const channelShare: { channel: Channel; value: number }[] = [
  { channel: 'direct', value: 4120 },
  { channel: 'search', value: 3380 },
  { channel: 'social', value: 1960 },
  { channel: 'referral', value: 1140 },
]

export const dashboardStats = {
  revenue: { value: 1286400, delta: 0.124 },
  orders: { value: 6912, delta: 0.068 },
  activeUsers: { value: 18432, delta: -0.021 },
  conversion: { value: 0.0347, delta: 0 },
}

export type ActivityKey = 'a1' | 'a2' | 'a3' | 'a4' | 'a5'

export const recentActivities: {
  id: string
  key: ActivityKey
  name: string
  target?: string
  minutesAgo: number
}[] = [
  { id: '1', key: 'a1', name: '林雨桐', target: '周子墨', minutesAgo: 4 },
  { id: '2', key: 'a2', name: '陈思远', target: '许嘉禾', minutesAgo: 26 },
  { id: '3', key: 'a3', name: '王若溪', minutesAgo: 75 },
  { id: '4', key: 'a4', name: '林雨桐', target: '赵一鸣', minutesAgo: 180 },
  { id: '5', key: 'a5', name: '何以安', minutesAgo: 320 },
]

export type TaskKey = 't1' | 't2' | 't3'
export const pendingTasks: { id: TaskKey; due: 'today' | 'week'; done: boolean }[] = [
  { id: 't1', due: 'today', done: false },
  { id: 't2', due: 'today', done: false },
  { id: 't3', due: 'week', done: true },
]
