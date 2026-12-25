import { cookies } from 'next/headers'

import { AppShell } from '@/components/layout/app-shell'
import { requirePageRole } from '@/lib/auth/page'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const role = await requirePageRole()
  const cookieStore = await cookies()
  const sidebarCookie = cookieStore.get('sidebar_state')?.value
  const defaultOpen = sidebarCookie === undefined ? true : sidebarCookie === 'true'

  return (
    <AppShell defaultOpen={defaultOpen} role={role}>
      {children}
    </AppShell>
  )
}
