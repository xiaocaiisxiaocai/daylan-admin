import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

/**
 * 区块加载遮罩：局部提交、刷新时盖住某一块内容，而不是整页转圈。
 * 加载期间内容 inert（不可聚焦、不可点击，读屏器也读不到），
 * 并通过 aria-busy 与 role="status" 告知「正在加载」。
 * 首次加载优先用骨架屏（Skeleton）；遮罩适合「已有内容、正在更新」。
 */
export function LoadingOverlay({
  loading,
  label,
  children,
  className,
}: {
  loading: boolean
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('loading-overlay', className)} aria-busy={loading}>
      <div inert={loading} className="loading-overlay__content" data-loading={loading || undefined}>
        {children}
      </div>
      {loading ? (
        <div className="loading-overlay__mask" role="status">
          <Spinner className="size-6" />
          <span className="loading-overlay__label">{label}</span>
        </div>
      ) : null}
    </div>
  )
}
