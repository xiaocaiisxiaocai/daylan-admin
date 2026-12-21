'use client'

import { enUS, zhCN } from 'date-fns/locale'

import { useI18n } from '@/components/providers/preferences-provider'

/** date-fns 与 react-day-picker 使用的区域设置，跟随界面语言 */
export function useDateFnsLocale() {
  const { locale } = useI18n()
  return locale === 'zh-CN' ? zhCN : enUS
}

/** 周起始日：中文环境周一，英文环境周日 */
export function useWeekStartsOn(): 0 | 1 {
  const { locale } = useI18n()
  return locale === 'zh-CN' ? 1 : 0
}
