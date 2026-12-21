import 'server-only'

import { getPreferences } from '@/lib/preferences/server'

import { createTranslator, getMessages } from './index'

/** 服务端组件 / generateMetadata 中使用 */
export async function getI18n() {
  const { locale } = await getPreferences()
  return { locale, t: createTranslator(locale), messages: getMessages(locale) }
}
