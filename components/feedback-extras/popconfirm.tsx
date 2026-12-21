'use client'

import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Spinner } from '@/components/ui/spinner'

/**
 * 气泡确认：就地确认一个轻量的危险操作（移除标签、撤销邀请），不打断整页的 Dialog。
 * 层级选择：可撤销的小操作用 Popconfirm；不可恢复、影响范围大的用 AlertDialog。
 * onConfirm 可以是异步的：确认期间按钮显示加载并禁用，失败时气泡保持打开，让用户重试。
 */
export function Popconfirm({
  title,
  description,
  onConfirm,
  confirmText,
  destructive = false,
  children,
}: {
  title: string
  description?: string
  onConfirm: () => void | Promise<void>
  confirmText?: string
  destructive?: boolean
  /** 触发元素（一个按钮），会被渲染为 Popover 的触发器 */
  children: React.ReactElement
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  return (
    <Popover open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <PopoverTrigger render={children} />
      <PopoverContent align="start" className="popconfirm" role="alertdialog" aria-label={title}>
        <div className="popconfirm__text">
          <p className="popconfirm__title">{title}</p>
          {description ? <p className="popconfirm__desc">{description}</p> : null}
        </div>
        <div className="popconfirm__actions">
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => setOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            size="sm"
            disabled={pending}
            onClick={async () => {
              setPending(true)
              try {
                await onConfirm()
                setOpen(false)
              } finally {
                setPending(false)
              }
            }}
          >
            {pending ? <Spinner data-icon="inline-start" /> : null}
            {confirmText ?? t('common.confirm')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
