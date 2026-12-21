import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleXIcon,
  FileQuestionIcon,
  InfoIcon,
  LockIcon,
  ServerCrashIcon,
  type LucideIcon,
} from 'lucide-react'

export type ResultStatus = 'success' | 'error' | 'warning' | 'info' | 'forbidden' | 'notFound' | 'serverError'

const ICONS: Record<ResultStatus, LucideIcon> = {
  success: CircleCheckIcon,
  error: CircleXIcon,
  warning: CircleAlertIcon,
  info: InfoIcon,
  forbidden: LockIcon,
  notFound: FileQuestionIcon,
  serverError: ServerCrashIcon,
}

/**
 * 结果页：操作完成、失败、无权限、404、500 等整页或区块级反馈。
 * 服务端组件，可直接用于 not-found.tsx / error.tsx。
 */
export function Result({
  status,
  title,
  description,
  actions,
  children,
  compact,
}: {
  status: ResultStatus
  title: string
  description?: string
  actions?: React.ReactNode
  children?: React.ReactNode
  compact?: boolean
}) {
  const Icon = ICONS[status]
  return (
    <section className="result" data-status={status} data-compact={compact || undefined} aria-labelledby={`result-${status}`}>
      <span className="result__icon" aria-hidden="true">
        <Icon />
      </span>
      <h2 id={`result-${status}`} className="result__title">
        {title}
      </h2>
      {description ? <p className="result__desc">{description}</p> : null}
      {children ? <div className="result__extra">{children}</div> : null}
      {actions ? <div className="result__actions">{actions}</div> : null}
    </section>
  )
}
