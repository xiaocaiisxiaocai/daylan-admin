import type { z } from 'zod'

/** 字段名 → 错误文案的 i18n key */
export type StepErrors = Record<string, string>

/** 每一步负责的字段；只做说明或核对的步骤传空数组 */
export type StepFields = { fields: readonly string[] }

/** 不属于任何字段的错误（对象级校验没有写 path）记在这个键下，不能丢掉，否则提交会没有反应 */
export const FORM_ERROR = ''

/** 用完整的 schema 校验，每个字段只保留第一条错误。嵌套字段的错误归到最外层的字段名 */
export function checkForm<Output>(schema: z.ZodType<Output>, values: unknown): { data: Output; errors?: undefined } | { errors: StepErrors; data?: undefined } {
  const result = schema.safeParse(values)
  if (result.success) return { data: result.data }
  const errors: StepErrors = {}
  for (const issue of result.error.issues) {
    const key = issue.path.length ? String(issue.path[0]) : FORM_ERROR
    errors[key] ??= issue.message
  }
  return { errors }
}

/** 某一步是否有错误。后面步骤还没填，校验完整 schema 时必然报错，只看这一步自己的字段 */
export const stepHasErrors = (step: StepFields, errors: StepErrors) => step.fields.some((field) => field in errors)

/** 第一个有错误的步骤；错误不属于任何步骤时返回 -1 */
export const firstInvalidStep = (steps: readonly StepFields[], errors: StepErrors) => steps.findIndex((step) => stepHasErrors(step, errors))

/** 去掉一个字段的错误；没有时返回原对象，避免多余的渲染 */
export function clearError(errors: StepErrors, field: string): StepErrors {
  if (!(field in errors)) return errors
  const { [field]: _removed, ...rest } = errors
  return rest
}
