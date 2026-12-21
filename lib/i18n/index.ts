import type { Locale } from '@/lib/preferences/config'

import enUS from './messages/en-US'
import zhCN from './messages/zh-CN'
import type { MessageKey, Messages, Translate, TranslateValues } from './types'

export type { MessageKey, Messages, Translate, TranslateValues }

const dictionaries: Record<Locale, Messages> = {
  'zh-CN': zhCN,
  'en-US': enUS,
}

export const localeLabels: Record<Locale, string> = {
  'zh-CN': '简体中文',
  'en-US': 'English',
}

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale] ?? zhCN
}

function lookup(messages: Messages, key: string): string | undefined {
  let node: unknown = messages
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) {
      node = (node as Record<string, unknown>)[part]
    } else {
      return undefined
    }
  }
  return typeof node === 'string' ? node : undefined
}

export function interpolate(template: string, values?: TranslateValues) {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  )
}

/** 缺失翻译时回退到中文源语言，再回退到 key 本身，保证界面不会出现空白 */
export function createTranslator(locale: Locale): Translate {
  const messages = getMessages(locale)
  return (key: MessageKey, values?: TranslateValues) =>
    interpolate(lookup(messages, key) ?? lookup(zhCN, key) ?? key, values)
}
