import { describe, expect, it } from 'vitest'

import { applyUserPatch, userPatchSchema, type User } from '@/lib/users/schema'

const user: User = {
  id: 'u1',
  name: '林知远',
  email: 'a@example.com',
  phone: '13800001000',
  role: 'editor',
  status: 'active',
  department: 'product',
  bio: '简介',
  createdAt: '2026-01-01T00:00:00.000Z',
  version: 1,
  lastActiveAt: null,
}
const patch = (input: object) => applyUserPatch(user, userPatchSchema.parse(input))

describe('编辑用户', () => {
  it('没传的字段保持不变', () => {
    expect(patch({ name: '新名字' })).toEqual({ ...user, name: '新名字' })
    expect(patch({})).toEqual(user)
  })
  it('空字符串表示清空电话与简介', () => {
    const next = patch({ phone: '', bio: '' })
    expect(next.phone).toBeUndefined()
    expect(next.bio).toBeUndefined()
    expect(next.name).toBe(user.name)
  })
  it('不能改动 id、创建时间；传了的字段仍要通过校验', () => {
    expect(patch({ id: 'x', createdAt: 'x' })).toEqual(user)
    expect(userPatchSchema.safeParse({ email: 'bad' }).success).toBe(false)
    expect(userPatchSchema.safeParse({ name: '' }).success).toBe(false)
  })
})
