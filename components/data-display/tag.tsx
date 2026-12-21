'use client'

import { XIcon } from 'lucide-react'

import { useI18n } from '@/components/providers/preferences-provider'
import { cn } from '@/lib/utils'

export type TagTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

/**
 * 标签：给内容打分类、状态、属性。与 Badge（数量 / 状态点缀）相比，Tag 更像「内容的一部分」，
 * 可关闭（用户添加的筛选项、收件人）或可切换（兴趣标签、筛选条件）。
 * 单行显示，过长时截断并用 title 提供完整内容。
 */
export function Tag({
  children,
  tone = 'neutral',
  onClose,
  className,
}: {
  children: string
  tone?: TagTone
  onClose?: () => void
  className?: string
}) {
  const { t } = useI18n()
  return (
    <span className={cn('tag', className)} data-tone={tone} title={children}>
      <span className="tag__text">{children}</span>
      {onClose ? (
        <button type="button" className="tag__close" aria-label={t('extras.tag.remove', { name: children })} onClick={onClose}>
          <XIcon aria-hidden="true" />
        </button>
      ) : null}
    </span>
  )
}

/** 可切换标签：用 aria-pressed 表达选中状态，键盘空格 / 回车可切换 */
export function CheckableTag({
  children,
  checked,
  onCheckedChange,
}: {
  children: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <button type="button" className="tag tag--checkable" aria-pressed={checked} data-checked={checked || undefined} onClick={() => onCheckedChange(!checked)}>
      <span className="tag__text">{children}</span>
    </button>
  )
}
