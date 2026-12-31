import { NextResponse } from 'next/server'
import { z } from 'zod'

import { recordAudit } from '@/lib/audit/store'
import { requirePermission } from '@/lib/auth/session'
import type { ImportIssue } from '@/lib/import/rows'
import { WRITE_LIMIT, rateLimit } from '@/lib/rate-limit'
import { USER_IMPORT_MAX, userInputSchema, type UserInput } from '@/lib/users/schema'
import { createUsers, isEmailTaken } from '@/lib/users/store'

const bodySchema = z.object({
  rows: z.array(z.unknown()).min(1).max(USER_IMPORT_MAX),
  /** 只检查不写入，用于预览时提前发现已被使用的邮箱 */
  dryRun: z.boolean().optional(),
})

/**
 * POST /api/users/import  { rows, dryRun? }
 * 要么全部写入，要么一条都不写：只要有一行有问题就返回 422 与逐行原因，
 * 否则用户分不清哪些已经导入，重试会产生重复数据。
 */
export async function POST(request: Request) {
  const limited = rateLimit(request, 'users:write', WRITE_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'users:create')
  if (denied) return denied
  const body = bodySchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return NextResponse.json({ message: 'Invalid input' }, { status: 400 })

  const issues: ImportIssue[] = []
  const inputs: UserInput[] = []
  const emails = new Set<string>()
  for (const [index, row] of body.data.rows.entries()) {
    const parsed = userInputSchema.safeParse(row)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) issues.push({ index, key: String(issue.path[0] ?? ''), message: issue.message })
      continue
    }
    const { email } = parsed.data
    if (emails.has(email) || isEmailTaken(email)) issues.push({ index, key: 'email', message: 'users.validation.emailTaken' })
    emails.add(email)
    inputs.push(parsed.data)
  }

  if (body.data.dryRun) return NextResponse.json({ issues, created: 0 })
  if (issues.length) return NextResponse.json({ message: 'Invalid rows', issues }, { status: 422 })
  const users = createUsers(inputs)
  recordAudit(request, 'user-import', { users })
  return NextResponse.json({ issues, created: users.length }, { status: 201 })
}
