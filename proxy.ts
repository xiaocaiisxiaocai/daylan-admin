import { NextResponse, type NextRequest } from 'next/server'

import { findRoutePermission } from '@/config/navigation'
import { decidePageAccess } from '@/lib/auth/page-access'
import { getRole } from '@/lib/auth/session'

/**
 * 页面访问控制的第一道：渲染之前就把未登录的访问送去登录页，并带上返回地址。
 * proxy 可能运行在独立进程里，读不到内存中的注销名单，因此不能只靠它：
 * (admin)/layout 与每个接口都会再校验一次。
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const access = decidePageAccess(getRole(request), findRoutePermission(pathname))
  if (access === 'allow') return NextResponse.next()

  const url = request.nextUrl.clone()
  url.search = ''
  if (access === 'forbidden') {
    url.pathname = '/forbidden'
    return NextResponse.rewrite(url)
  }
  url.pathname = '/login'
  url.searchParams.set('next', pathname + search)
  return NextResponse.redirect(url)
}

export const config = {
  // 接口自行校验；静态资源（_next、带扩展名的文件）不需要登录
  matcher: ['/((?!api/|_next/|.*\\.[^/]+$).*)'],
}
