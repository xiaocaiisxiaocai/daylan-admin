import { NextResponse } from 'next/server'
import { z } from 'zod'

import { recordAudit } from '@/lib/audit/store'
import { requirePermission } from '@/lib/auth/session'
import { READ_LIMIT, WRITE_LIMIT, rateLimit } from '@/lib/rate-limit'
import { parseUserListParams, queryUsers } from '@/lib/users/list'
import { userInputSchema } from '@/lib/users/schema'
import { createUser, deleteUsers, isEmailTaken, listUsers } from '@/lib/users/store'

/**
 * GET /api/users?page=1&size=10&sort=createdAt.desc&q=&role=admin,editor&status=&f=<Query JSON>&tz=-480
 * 返回 { items, total, page, pageSize, facets }；参数协议见 lib/table/list-params.ts。
 * 导出全部：追加 all=1（上限 5000 行）。
 */
export async function GET(request: Request) {
  const limited = rateLimit(request, 'users:read', READ_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'users:view')
  if (denied) return denied
  const params = parseUserListParams(new URL(request.url).searchParams)
  return NextResponse.json(queryUsers(listUsers(), params), { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const limited = rateLimit(request, 'users:write', WRITE_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'users:create')
  if (denied) return denied
  const parsed = userInputSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid input', issues: z.flattenError(parsed.error).fieldErrors }, { status: 422 })
  }
  if (isEmailTaken(parsed.data.email)) {
    return NextResponse.json({ message: 'users.validation.emailTaken', issues: { email: ['users.validation.emailTaken'] } }, { status: 409 })
  }
  const user = createUser(parsed.data)
  recordAudit(request, 'user-create', { users: [user] })
  return NextResponse.json(user, { status: 201 })
}

const bulkDeleteSchema = z.object({ ids: z.array(z.string().max(40)).min(1).max(100) })

export async function DELETE(request: Request) {
  const limited = rateLimit(request, 'users:write', WRITE_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'users:delete')
  if (denied) return denied
  const parsed = bulkDeleteSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ message: 'Invalid input' }, { status: 422 })
  const removed = deleteUsers(parsed.data.ids)
  if (removed.length) recordAudit(request, 'user-delete', { users: removed })
  return NextResponse.json({ removed: removed.length })
}
