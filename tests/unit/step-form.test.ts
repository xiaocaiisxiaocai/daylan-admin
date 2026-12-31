import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { FORM_ERROR, checkForm, clearError, firstInvalidStep, stepHasErrors } from '@/lib/forms/steps'
import { EMPTY_ONBOARDING, onboardingSchema } from '@/lib/showcase/onboarding'

const steps = [{ fields: ['name', 'email', 'phone'] }, { fields: ['department', 'startDate', 'contract', 'endDate'] }, { fields: ['agree'] }]
const day = (date: number) => new Date(2027, 0, date)
const filled = { ...EMPTY_ONBOARDING, name: ' 周雨 ', email: 'Zhou@Example.com', department: 'design', startDate: day(4), agree: true }

describe('checkForm', () => {
  it('通过时返回整理后的数据', () => {
    const { data, errors } = checkForm(onboardingSchema, filled)
    expect(errors).toBeUndefined()
    expect(data).toMatchObject({ name: '周雨', email: 'zhou@example.com' })
  })

  it('每个字段只保留第一条错误，嵌套字段归到最外层', () => {
    const schema = z.object({ code: z.string().min(3, 'short').regex(/^\d+$/, 'digits'), items: z.array(z.object({ price: z.number('price') })) })
    expect(checkForm(schema, { code: 'a', items: [{ price: 1 }, { price: '2' }] }).errors).toEqual({ code: 'short', items: 'price' })
  })

  it('没有写 path 的对象级错误也会保留', () => {
    const schema = z.object({ a: z.number(), b: z.number() }).refine((value) => value.a < value.b, 'order')
    const { errors = {} } = checkForm(schema, { a: 2, b: 1 })
    expect(errors).toEqual({ [FORM_ERROR]: 'order' })
    expect(firstInvalidStep([{ fields: ['a'] }, { fields: ['b'] }], errors)).toBe(-1)
  })
})

describe('按步骤归类错误', () => {
  const errorsOf = (values: unknown) => checkForm(onboardingSchema, values).errors ?? {}

  it('只看当前步骤的字段，后面没填的步骤不影响', () => {
    const errors = errorsOf({ ...EMPTY_ONBOARDING, name: '周雨', email: 'a@b.co' })
    expect(steps.map((step) => stepHasErrors(step, errors))).toEqual([false, true, true])
    expect(firstInvalidStep(steps, errors)).toBe(1)
  })

  it('跨字段规则在后面的步骤没填时就能发现', () => {
    const intern = { ...filled, agree: false, contract: 'intern' }
    expect(errorsOf(intern).endDate).toBe('stepForm.demo.errors.endDate')
    // 同一步的错误一次全部列出，不能改完一个才出现下一个
    expect(errorsOf({ ...EMPTY_ONBOARDING, contract: 'intern' })).toMatchObject({ startDate: 'stepForm.demo.errors.startDate', endDate: 'stepForm.demo.errors.endDate' })
    expect(errorsOf({ ...intern, endDate: day(4) }).endDate).toBe('stepForm.demo.errors.endBeforeStart')
    expect(errorsOf({ ...intern, endDate: day(5) })).toEqual({ agree: 'stepForm.demo.errors.agree' })
  })
})

it('clearError 只去掉指定字段，没有该字段时返回原对象', () => {
  const errors = { a: '1', b: '2' }
  expect(clearError(errors, 'a')).toEqual({ b: '2' })
  expect(clearError(errors, 'c')).toBe(errors)
})
