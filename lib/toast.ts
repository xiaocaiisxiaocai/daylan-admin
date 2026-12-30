import { toast } from 'sonner'

const shown = new Set<string>()

/**
 * 错误提示：不自动消失，由用户手动关闭（docs/interaction-guidelines.md §9）；相同内容只保留一条。
 * 不要直接用 toast.error，它几秒后就消失，用户可能根本没看到。
 */
export function toastError(message: string) {
  shown.add(message)
  // eslint-disable-next-line no-restricted-syntax
  toast.error(message, { id: message, duration: Number.POSITIVE_INFINITY, onDismiss: () => shown.delete(message) })
}

/** 重试前调用：收起上一次的错误，否则重试成功后旧错误还留在屏幕上 */
export function dismissErrors() {
  for (const id of shown) toast.dismiss(id)
  shown.clear()
}
