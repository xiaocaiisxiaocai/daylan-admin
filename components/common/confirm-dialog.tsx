'use client'

import { useId, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  /** 高危批量操作：输入这段文字（对象名或数量）后才能确认 */
  requireText?: string
  /** 支持异步：执行期间按钮显示 Spinner，成功后自动关闭；抛错则保持打开，错误提示由调用方负责 */
  onConfirm: () => void | Promise<void>
}

export function ConfirmDialog({ open, onOpenChange, ...props }: ConfirmDialogProps) {
  const [pending, setPending] = useState(false)
  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialogContent>
        {/* 内容随关闭卸载，下次打开时已输入的确认文字是空的 */}
        <ConfirmBody {...props} pending={pending} setPending={setPending} onClose={() => onOpenChange(false)} />
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ConfirmBody({
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = true,
  requireText,
  onConfirm,
  pending,
  setPending,
  onClose,
}: Omit<ConfirmDialogProps, 'open' | 'onOpenChange'> & {
  pending: boolean
  setPending: (pending: boolean) => void
  onClose: () => void
}) {
  const { t } = useI18n()
  const inputId = useId()
  const [typed, setTyped] = useState('')
  const locked = requireText !== undefined && typed.normalize('NFKC').trim() !== requireText

  async function handleConfirm() {
    if (pending || locked) return
    setPending(true)
    try {
      await onConfirm()
      onClose()
    } catch {
      // 保持打开，用户可以重试或取消
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
      </AlertDialogHeader>
      {requireText !== undefined ? (
        <div className="confirm-dialog__field">
          <Label htmlFor={inputId}>{t('common.typeToConfirm', { value: requireText })}</Label>
          <Input
            id={inputId}
            autoComplete="off"
            value={typed}
            disabled={pending}
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
              event.preventDefault()
              void handleConfirm()
            }}
          />
        </div>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>{cancelLabel ?? t('common.cancel')}</AlertDialogCancel>
        <Button variant={destructive ? 'destructive' : 'default'} disabled={pending || locked} onClick={handleConfirm}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {confirmLabel ?? t('common.confirm')}
        </Button>
      </AlertDialogFooter>
    </>
  )
}
