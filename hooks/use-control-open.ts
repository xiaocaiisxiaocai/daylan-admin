import { useState } from 'react'

/**
 * 弹层的开关状态，禁用时强制关闭。
 * 只禁用触发按钮不够：提交表单时弹层可能正开着，用户仍能在里面改值。
 */
export function useControlOpen(disabled: boolean) {
  const [open, setOpen] = useState(false)
  // 渲染期间直接复位，恢复可用后不会自己弹出来
  if (disabled && open) setOpen(false)
  return [open && !disabled, setOpen] as const
}
