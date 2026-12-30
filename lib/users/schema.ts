import { z } from 'zod'

export const USER_ROLES = ['admin', 'editor', 'viewer'] as const
export const USER_STATUSES = ['active', 'invited', 'suspended'] as const
export const DEPARTMENTS = ['product', 'engineering', 'design', 'operations', 'sales'] as const

export type UserRole = (typeof USER_ROLES)[number]
export type UserStatus = (typeof USER_STATUSES)[number]
export type Department = (typeof DEPARTMENTS)[number]

export type User = {
  id: string
  name: string
  email: string
  phone?: string
  role: UserRole
  status: UserStatus
  department: Department
  bio?: string
  createdAt: string
  lastActiveAt: string | null
  /** 每次修改加一，用来发现多人同时编辑，见 lib/versioning.ts */
  version: number
}

/**
 * 前后端共用的校验 schema。错误信息使用 i18n key，
 * 由前端翻译后展示，服务端直接返回 key。
 */
export const userInputSchema = z.object({
  name: z.string().trim().min(1, 'users.validation.nameRequired').max(32, 'users.validation.nameTooLong'),
  email: z.string().trim().toLowerCase().pipe(z.email('users.validation.emailInvalid')),
  phone: z
    .string()
    .trim()
    .regex(/^(1\d{10})?$/, 'users.validation.phoneInvalid')
    .optional(),
  role: z.enum(USER_ROLES),
  status: z.enum(USER_STATUSES),
  department: z.enum(DEPARTMENTS),
  bio: z.string().trim().max(200, 'users.validation.bioTooLong').optional(),
})

export type UserInput = z.infer<typeof userInputSchema>

/** 一次最多导入的行数，前后端共用 */
export const USER_IMPORT_MAX = 500

/** 编辑用户：只传要修改的字段 */
export const userPatchSchema = userInputSchema.partial()

export type UserPatch = z.infer<typeof userPatchSchema>

/** 没传的字段保持不变；电话与简介传空字符串表示清空 */
export function applyUserPatch(user: User, patch: UserPatch): User {
  const changes = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined))
  const next: User = { ...user, ...changes }
  return { ...next, phone: next.phone || undefined, bio: next.bio || undefined }
}
