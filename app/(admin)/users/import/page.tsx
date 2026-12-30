import type { Metadata } from 'next'

import { UserImportView } from '@/components/features/users/user-import-view'
import { requirePageRole } from '@/lib/auth/page'
import { getI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('users.import.title'), description: t('users.import.description') }
}

export default async function UserImportPage() {
  // 菜单只登记了 /users（查看权限），导入需要创建权限，必须在这里校验
  await requirePageRole('users:create')
  return <UserImportView />
}
