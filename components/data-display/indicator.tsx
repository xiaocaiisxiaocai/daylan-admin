import { cn } from '@/lib/utils'

/**
 * 角标：在头像、图标按钮、菜单项右上角显示数量或状态点。
 * count 超过 max 显示「99+」；count 为 0 时默认隐藏（showZero 可保留）。
 * label 提供给读屏器：「3 条未读消息」；角标本身对读屏器隐藏，避免只读出一个孤立的数字。
 */
export function Indicator({
  children,
  count,
  dot = false,
  max = 99,
  showZero = false,
  tone = 'danger',
  label,
}: {
  children: React.ReactNode
  count?: number
  dot?: boolean
  max?: number
  showZero?: boolean
  tone?: 'danger' | 'primary' | 'success' | 'warning'
  label?: string
}) {
  const visible = dot || (count !== undefined && (count > 0 || showZero))
  return (
    <span className="indicator">
      {children}
      {visible ? (
        <span className={cn('indicator__badge', dot && 'indicator__badge--dot')} data-tone={tone} aria-hidden="true">
          {dot ? null : count !== undefined && count > max ? `${max}+` : count}
        </span>
      ) : null}
      {visible && label ? <span className="sr-only">{label}</span> : null}
    </span>
  )
}
