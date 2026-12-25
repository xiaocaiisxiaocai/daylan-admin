import { NextResponse } from 'next/server'
import { z } from 'zod'

import { requirePermission } from '@/lib/auth/session'
import { WRITE_LIMIT, rateLimit } from '@/lib/rate-limit'
import { userPatchSchema } from '@/lib/users/schema'
import { deleteUsers, isEmailTaken, updateUser } from '@/lib/users/store'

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
  if (parsed.data.email && isEmailTaken(parsed.data.email, id)) {
    return NextResponse.json({ message: 'users.validation.emailTaken', issues: { email: ['users.validation.emailTaken'] } }, { status: 409 })
  }
  const user = updateUser(id, parsed.data)
  if (!user) return NextResponse.json({ message: 'Not found' }, { status: 404 })
  return NextResponse.json(user)
}

export async function DELETE(request: Request, { params }: Context) {
  const limited = rateLimit(request, 'users:write', WRITE_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'users:delete')
  if (denied) return denied
  const { id } = await params
  const removed = deleteUsers([id])
  if (!removed) return NextResponse.json({ message: 'Not found' }, { status: 404 })
  return new NextResponse(null, { status: 204 })
}
