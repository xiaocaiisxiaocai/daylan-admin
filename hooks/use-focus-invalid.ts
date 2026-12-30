import { useCallback, useEffect, useReducer, useRef } from 'react'

/**
 * 提交失败后把焦点移到第一个错误字段。
 * 错误状态要等重新渲染才出现，出错的字段还可能在另一个标签页里，因此先登记，等它出现再聚焦。
 */
export function useFocusInvalid() {
  const formRef = useRef<HTMLFormElement>(null)
  const requested = useRef(false)
  const [, rerender] = useReducer((count: number) => count + 1, 0)

  useEffect(() => {
    if (!requested.current) return
    const field = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    if (!field) return
    requested.current = false
    field.focus()
  })

  const focusInvalid = useCallback(() => {
    requested.current = true
    // 错误文案和上次相同时表单不会重新渲染，上面的 effect 也就不会执行，所以主动触发一次
    rerender()
  }, [])

  return { formRef, focusInvalid }
}
