import { NextResponse } from 'next/server'
import { z } from 'zod'

import { diffSettings } from '@/lib/audit/diff'
import { recordAudit } from '@/lib/audit/store'
import { requirePermission } from '@/lib/auth/session'
import { READ_LIMIT, WRITE_LIMIT, rateLimit } from '@/lib/rate-limit'
import { settingsSchema } from '@/lib/settings/schema'
import { getSettings, saveSettings } from '@/lib/settings/store'
import { conflictResponse, isStale } from '@/lib/versioning'

export async function GET(request: Request) {
  const limited = rateLimit(request, 'settings:read', READ_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'settings:view')
  if (denied) return denied
  return NextResponse.json(getSettings(), { headers: { 'Cache-Control': 'no-store' } })
}

/** 整体保存：三个标签页是同一张表单，一次提交全部字段 */
export async function PUT(request: Request) {
  const limited = rateLimit(request, 'settings:write', WRITE_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'settings:update')
  if (denied) return denied
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ message: 'Invalid input', issues: z.flattenError(parsed.error).fieldErrors }, { status: 422 })
  }
  const current = getSettings()
  if (isStale(request, current.version)) return conflictResponse(current)
  const saved = saveSettings(parsed.data)
  const changes = diffSettings(current, saved)
  if (changes.length) recordAudit(request, 'settings-update', { changes })
  return NextResponse.json(saved)
}
