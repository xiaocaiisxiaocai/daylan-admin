import type zhCN from './messages/zh-CN'

export type Messages = typeof zhCN

/** 所有字符串叶子节点的点路径，如 'users.fields.name'。数组节点不参与，请通过 messages 直接读取。 */
export type MessageKey<T = Messages, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : T[K] extends readonly unknown[]
      ? never
      : MessageKey<T[K], `${Prefix}${K}.`>
}[keyof T & string]

export type TranslateValues = Record<string, string | number>
export type Translate = (key: MessageKey, values?: TranslateValues) => string
