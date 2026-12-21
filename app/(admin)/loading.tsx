import { Skeleton } from '@/components/ui/skeleton'
import { getI18n } from '@/lib/i18n/server'

/** 路由切换加载态：与页面结构一致的骨架（页头 + 统计卡 + 内容块），避免布局跳动 */
export default async function AdminLoading() {
  const { t } = await getI18n()
  return (
    <div className="page" aria-busy="true">
      <span className="sr-only" role="status">
        {t('pages.loading')}
      </span>
      <div className="page-skeleton__header" aria-hidden="true">
        <Skeleton className="page-skeleton__eyebrow" />
        <Skeleton className="page-skeleton__title" />
        <Skeleton className="page-skeleton__desc" />
      </div>
      <div className="page-skeleton__stats" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="page-skeleton__stat" />
        ))}
      </div>
      <Skeleton className="page-skeleton__block" aria-hidden="true" />
    </div>
  )
}
