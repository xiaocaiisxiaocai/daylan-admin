import { useCallback, useEffect, useReducer, useRef } from 'react'

const FOCUSABLE = ['input', 'select', 'textarea', 'button', '[tabindex]', '[contenteditable="true"]']
  .map((selector) => `${selector}:not(:disabled, [tabindex="-1"])`)
  .join(',')

/** 穿梭框、签名板是普通 group，不支持 aria-invalid，用 data-invalid 标记 */
const INVALID = '[aria-invalid="true"], [data-slot="control-group"][data-invalid]'

/** 单选组、穿梭框、签名板的错误标在外层容器上，容器自身不能聚焦：取当前选中项，没有则取第一个可聚焦的元素 */
function focusTarget(field: HTMLElement) {
  if (field.matches(FOCUSABLE)) return field
  return field.querySelector<HTMLElement>('input:checked:not(:disabled)') ?? field.querySelector<HTMLElement>(FOCUSABLE) ?? field
}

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
    const field = formRef.current?.querySelector<HTMLElement>(INVALID)
    if (!field) return
    requested.current = false
    focusTarget(field).focus()
  })

  const focusInvalid = useCallback(() => {
    requested.current = true
    // 错误文案和上次相同时表单不会重新渲染，上面的 effect 也就不会执行，所以主动触发一次
    rerender()
  }, [])

  return { formRef, focusInvalid }
}
