import { NextResponse } from 'next/server'

import { parseAuditListParams, queryAudit } from '@/lib/audit/list'
import { listAudit } from '@/lib/audit/store'
import { requirePermission } from '@/lib/auth/session'
import { READ_LIMIT, rateLimit } from '@/lib/rate-limit'

/**
 * GET /api/audit?page=1&size=10&q=&action=user-create,user-delete&since=<毫秒>&until=<毫秒>&all=1
 * 只读：日志由各个写接口调用 recordAudit 产生，不提供修改或删除。
 */
export async function GET(request: Request) {
  const limited = rateLimit(request, 'audit:read', READ_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'audit:view')
  if (denied) return denied
  const params = parseAuditListParams(new URL(request.url).searchParams)
  return NextResponse.json(queryAudit(listAudit(), params), { headers: { 'Cache-Control': 'no-store' } })
}
