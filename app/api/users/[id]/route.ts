import { NextResponse } from 'next/server'
import { z } from 'zod'

import { diffUser } from '@/lib/audit/diff'
import { recordAudit } from '@/lib/audit/store'
import { requirePermission } from '@/lib/auth/session'
import { WRITE_LIMIT, rateLimit } from '@/lib/rate-limit'
import { userPatchSchema } from '@/lib/users/schema'
import { deleteUsers, findUser, isEmailTaken, updateUser } from '@/lib/users/store'
import { conflictResponse, isStale } from '@/lib/versioning'

type Context = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: Context) {
  const limited = rateLimit(request, 'users:write', WRITE_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'users:update')
  if (denied) return denied
  const { id } = await params
  const parsed = userPatchSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid input', issues: z.flattenError(parsed.error).fieldErrors }, { status: 422 })
  }
  // 接入数据库后，版本比较要和更新放在同一条语句里（UPDATE … WHERE id = ? AND version = ?），否则两个请求可能同时通过检查
  const current = findUser(id)
  if (!current) return NextResponse.json({ message: 'Not found' }, { status: 404 })
  if (isStale(request, current.version)) return conflictResponse(current)
  if (parsed.data.email && isEmailTaken(parsed.data.email, id)) {
    return NextResponse.json({ message: 'users.validation.emailTaken', issues: { email: ['users.validation.emailTaken'] } }, { status: 409 })
  }
  const user = updateUser(id, parsed.data)
  if (!user) return NextResponse.json({ message: 'Not found' }, { status: 404 })
  // 打开表单后没有改动就保存，不算一次操作
  const changes = diffUser(current, user)
  if (changes.length) recordAudit(request, 'user-update', { users: [user], changes })
  return NextResponse.json(user)
}

export async function DELETE(request: Request, { params }: Context) {
  const limited = rateLimit(request, 'users:write', WRITE_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'users:delete')
  if (denied) return denied
  const { id } = await params
  const removed = deleteUsers([id])
  if (!removed.length) return NextResponse.json({ message: 'Not found' }, { status: 404 })
  recordAudit(request, 'user-delete', { users: removed })
  return new NextResponse(null, { status: 204 })
}
