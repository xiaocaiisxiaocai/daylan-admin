import { z } from 'zod'

import { DEPARTMENTS, userInputSchema, type Department } from '@/lib/users/schema'

/** 分步表单示例（员工入职）的数据与校验 */
export const CONTRACTS = ['fullTime', 'intern'] as const
export type Contract = (typeof CONTRACTS)[number]

const job = z.object({
  startDate: z.date('stepForm.demo.errors.startDate'),
  contract: z.enum(CONTRACTS),
  endDate: z.date().optional(),
})

/**
 * 跨字段的规则要写 path，否则不知道该标在哪个字段上。
 * 还要写 when：zod 默认等所有字段都通过才执行跨字段规则，而后面的步骤此时还没填，不写就要到最后提交才发现。
 * when 只检查这条规则用到的字段，否则别的字段没填时，这条错误要等下一次才出现。
 */
const whenValid = (schema: z.ZodType) => (payload: { value: unknown }) => schema.safeParse(payload.value).success

export const onboardingSchema = userInputSchema
  .pick({ name: true, email: true, phone: true })
  .extend(job.shape)
  .extend({
    department: z.enum(DEPARTMENTS, 'stepForm.demo.errors.department'),
    agree: z.literal(true, 'stepForm.demo.errors.agree'),
  })
  .refine((value) => value.contract !== 'intern' || value.endDate !== undefined, { path: ['endDate'], message: 'stepForm.demo.errors.endDate', when: whenValid(job.pick({ contract: true })) })
  .refine((value) => value.contract !== 'intern' || !value.endDate || value.endDate > value.startDate, {
    path: ['endDate'],
    message: 'stepForm.demo.errors.endBeforeStart',
    when: whenValid(job),
  })

export type Onboarding = z.infer<typeof onboardingSchema>

/** 填写过程中的值：还没选的部门是空字符串，日期是 undefined */
export type OnboardingDraft = {
  name: string
  email: string
  phone: string
  department: Department | ''
  startDate: Date | undefined
  contract: Contract
  endDate: Date | undefined
  agree: boolean
}

export const EMPTY_ONBOARDING: OnboardingDraft = {
  name: '',
  email: '',
  phone: '',
  department: '',
  startDate: undefined,
  contract: 'fullTime',
  endDate: undefined,
  agree: false,
}
