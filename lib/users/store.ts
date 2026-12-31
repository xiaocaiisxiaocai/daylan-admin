import 'server-only'

import { DEPARTMENTS, USER_ROLES, USER_STATUSES, applyUserPatch, type User, type UserInput, type UserPatch } from './schema'

/**
 * 演示用内存数据源（服务重启后重置）。
 * 接入真实后端时只需替换本文件的实现，API 路由与前端无需改动。
 */

const NAMES = [
  ['林知远', 'zhiyuan.lin'],
  ['周雨桐', 'yutong.zhou'],
  ['陈墨', 'mo.chen'],
  ['许嘉禾', 'jiahe.xu'],
  ['沈清和', 'qinghe.shen'],
  ['顾言', 'yan.gu'],
  ['韩悦', 'yue.han'],
  ['宋景行', 'jingxing.song'],
  ['唐溪', 'xi.tang'],
  ['陆子衿', 'zijin.lu'],
  ['白屿', 'yu.bai'],
  ['方以宁', 'yining.fang'],
  ['程一诺', 'yinuo.cheng'],
  ['叶安', 'an.ye'],
  ['苏晚', 'wan.su'],
  ['孟川', 'chuan.meng'],
  ['温书', 'shu.wen'],
  ['江北辰', 'beichen.jiang'],
  ['罗小满', 'xiaoman.luo'],
  ['秦朗', 'lang.qin'],
  ['杜若', 'ruo.du'],
  ['姚星河', 'xinghe.yao'],
  ['谢南乔', 'nanqiao.xie'],
  ['贺知书', 'zhishu.he'],
] as const

const DAY = 86_400_000
const now = Date.now()

function seed(): User[] {
  return NAMES.map(([name, handle], index) => {
    const status = USER_STATUSES[index % 7 === 3 ? 2 : index % 5 === 4 ? 1 : 0]
    return {
      id: `u_${(1000 + index).toString(36)}`,
      name,
      email: `${handle}@daylan.cn`,
      phone: index % 3 === 0 ? `1380000${(1000 + index * 37).toString().slice(-4)}` : undefined,
      role: USER_ROLES[index === 0 ? 0 : index % 4 === 0 ? 0 : index % 3 === 0 ? 2 : 1],
      status,
      department: DEPARTMENTS[index % DEPARTMENTS.length],
      createdAt: new Date(now - (index * 9 + 3) * DAY).toISOString(),
      lastActiveAt: status === 'invited' ? null : new Date(now - ((index * 7919) % 72) * 3_600_000).toISOString(),
      version: 1,
    }
  })
}

const globalStore = globalThis as unknown as { __users?: User[] }
const users: User[] = (globalStore.__users ??= seed())

export function listUsers() {
  return [...users].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function isEmailTaken(email: string, exceptId?: string) {
  return users.some((user) => user.email === email && user.id !== exceptId)
}

export function findUser(id: string) {
  return users.find((user) => user.id === id) ?? null
}

export function createUser(input: UserInput, createdAt = Date.now()): User {
  const user: User = {
    ...input,
    phone: input.phone || undefined,
    bio: input.bio || undefined,
    id: `u_${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date(createdAt).toISOString(),
    lastActiveAt: null,
    version: 1,
  }
  users.unshift(user)
  return user
}

/**
 * 批量创建：列表里的顺序与导入文件一致。
 * 列表按创建时间倒序，时间相同时按随机的 id 排，所以同一批要依次相差 1 毫秒，不能共用一个时间
 */
export function createUsers(inputs: readonly UserInput[]): User[] {
  const start = Date.now()
  const created = [...inputs.entries()].reverse().map(([index, input]) => createUser(input, start - index))
  return created.reverse()
}

export function updateUser(id: string, patch: UserPatch): User | null {
  const index = users.findIndex((user) => user.id === id)
  if (index === -1) return null
  users[index] = { ...applyUserPatch(users[index], patch), version: users[index].version + 1 }
  return users[index]
}

/** 返回实际删除的用户，不存在的 id 忽略 */
export function deleteUsers(ids: string[]): User[] {
  const removed: User[] = []
  for (const id of ids) {
    const index = users.findIndex((user) => user.id === id)
    if (index !== -1) removed.push(...users.splice(index, 1))
  }
  return removed
}
