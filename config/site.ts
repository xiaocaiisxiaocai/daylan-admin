export const siteConfig = {
  name: '黛蓝 Admin',
  shortName: '黛',
  repo: 'https://github.com',
} as const

export type CurrentUser = {
  name: string
  email: string
  avatar?: string
}

/** 接入真实认证后，由会话数据替换 */
export const currentUser: CurrentUser = {
  name: '林知远',
  email: 'zhiyuan.lin@example.com',
}
