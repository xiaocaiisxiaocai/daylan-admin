/**
 * 输入类组件的统一状态接口，写法与原生 input 一致，可直接配合 Field / FieldError 使用：
 *   <TreeSelect disabled={pending} aria-invalid={Boolean(error)} aria-describedby={error ? 'dept-error' : undefined} />
 */
export type FormControlProps = {
  /** 整体禁用：不能修改、不能打开弹层；已打开的弹层会随之关闭 */
  disabled?: boolean
  /** 外部校验（表单提交、服务端返回）判定有误；组件自身的格式校验独立生效 */
  'aria-invalid'?: boolean
  /** 外部错误或说明文字的元素 id */
  'aria-describedby'?: string
}

/** 合并多个元素 id（外部错误 + 组件自带提示）；都没有时返回 undefined，避免输出空属性 */
export const joinIds = (...ids: (string | false | null | undefined)[]): string | undefined => ids.filter(Boolean).join(' ') || undefined
