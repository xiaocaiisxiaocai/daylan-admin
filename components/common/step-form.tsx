'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { z } from 'zod'

import { Steps } from '@/components/common/display'
import { LoadingOverlay } from '@/components/feedback-extras/loading-overlay'
import { useI18n } from '@/components/providers/preferences-provider'
import { useUnsavedChanges } from '@/components/providers/unsaved-changes'
import { Button } from '@/components/ui/button'
import { useFocusInvalid } from '@/hooks/use-focus-invalid'
import { errorMessageKey } from '@/lib/error-message'
import { checkForm, clearError, firstInvalidStep, stepHasErrors, type StepErrors } from '@/lib/forms/steps'
import type { MessageKey } from '@/lib/i18n'
import { dismissErrors, toastError } from '@/lib/toast'

/** 传给每一步 render 的工具 */
export type StepFormApi<Values> = {
  values: Values
  set: <K extends keyof Values & string>(key: K, value: Values[K]) => void
  /** 翻译后的错误文案；还没点过「下一步」时为空 */
  error: (key: keyof Values & string) => string | undefined
  /** 展开到输入组件上：id，以及出错时的 aria-invalid 与 aria-describedby */
  control: (key: keyof Values & string) => { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }
  /** 展开到 FieldError 上 */
  message: (key: keyof Values & string) => { id: string; children?: string }
  /** 返回前面的某一步，用于核对页的「修改」。不能往后跳，后面的步骤要先通过校验 */
  goTo: (step: number) => void
}

export type FormStep<Values> = {
  title: string
  description?: string
  /** 这一步填写的字段。点「下一步」只检查它们；提交后的错误也据此回到对应的步骤 */
  fields: readonly (keyof Values & string)[]
  render: (form: StepFormApi<Values>) => React.ReactNode
}

export type StepFormProps<Values extends object, Output> = {
  /** 完整表单的 schema，与接口共用；错误信息使用 i18n key */
  schema: z.ZodType<Output>
  /** 只在首次渲染时使用 */
  initialValues: Values
  steps: readonly FormStep<Values>[]
  /** 返回「字段 → i18n key」表示服务端拒绝，会回到对应的步骤并标出；抛出错误则提示失败，内容保留 */
  onSubmit: (data: Output) => Promise<Partial<Record<keyof Values & string, MessageKey>> | void>
  submitLabel?: string
  /** 提交成功后显示的内容；restart 清空后重新填写 */
  renderDone: (data: Output, restart: () => void) => React.ReactNode
}

/**
 * 分步表单：每步单独校验，返回时内容保留，最后一次性提交。
 * 字段的值必须都放在 form.values 里：切换步骤会卸载上一步，组件内部的状态不会保留。
 */
export function StepForm<Values extends object, Output>({ schema, initialValues, steps, onSubmit, submitLabel, renderDone }: StepFormProps<Values, Output>) {
  const { t } = useI18n()
  const id = useId()
  const { formRef, focusInvalid } = useFocusInvalid()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const doneRef = useRef<HTMLDivElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  /** 重新渲染后焦点要去的地方：换步骤、提交失败都会让原来的焦点消失 */
  const nextFocus = useRef<'title' | 'submit' | 'done' | null>(null)

  const [initial] = useState(initialValues)
  const [values, setValues] = useState(initialValues)
  const [current, setCurrent] = useState(0)
  /** 点过「下一步」的最后一步。没点过的步骤不显示错误，点过的随输入实时校验 */
  const [attempted, setAttempted] = useState(-1)
  const [rejected, setRejected] = useState<StepErrors>({})
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState<{ data: Output } | null>(null)

  const step = steps[current]
  const isLast = current === steps.length - 1
  const invalid = checkForm(schema, values).errors ?? {}
  const visible: StepErrors = current <= attempted ? { ...invalid, ...rejected } : rejected

  useUnsavedChanges(!saved && JSON.stringify(values) !== JSON.stringify(initial))

  useEffect(() => {
    if (!nextFocus.current || pending) return
    const target = { title: titleRef, submit: submitRef, done: doneRef }[nextFocus.current].current
    nextFocus.current = null
    target?.focus()
  })

  function move(index: number) {
    nextFocus.current = 'title'
    setCurrent(index)
  }

  function restart() {
    setValues(initial)
    setAttempted(-1)
    setRejected({})
    setSaved(null)
    move(0)
  }

  /** 回到第一个出错的步骤并聚焦；错误不属于任何字段时只能弹出提示 */
  function reveal(errors: StepErrors) {
    const index = firstInvalidStep(steps, errors)
    if (index < 0) {
      nextFocus.current = 'submit'
      toastError(t(Object.values(errors)[0] as MessageKey))
      return
    }
    setCurrent(index)
    focusInvalid()
  }

  async function submit() {
    if (pending) return
    dismissErrors()
    setAttempted((previous) => Math.max(previous, current))
    if (!isLast) {
      if (stepHasErrors(step, { ...invalid, ...rejected })) focusInvalid()
      else move(current + 1)
      return
    }
    const { data, errors } = checkForm(schema, values)
    if (errors) return reveal(errors)

    setRejected({})
    setPending(true)
    try {
      const refused = (await onSubmit(data as Output)) as StepErrors | undefined
      if (refused && Object.keys(refused).length) {
        setRejected(refused)
        reveal(refused)
      } else {
        nextFocus.current = 'done'
        setSaved({ data: data as Output })
      }
    } catch (error) {
      nextFocus.current = 'submit'
      toastError(t(errorMessageKey(error)))
    } finally {
      setPending(false)
    }
  }

  const error = (key: string) => (visible[key] ? t(visible[key] as MessageKey) : undefined)
  const form: StepFormApi<Values> = {
    values,
    set: (key, value) => {
      setValues((previous) => ({ ...previous, [key]: value }))
      setRejected((previous) => clearError(previous, key))
    },
    error,
    control: (key) => ({ id: `${id}-${key}`, ...(error(key) ? { 'aria-invalid': true, 'aria-describedby': `${id}-${key}-error` } : {}) }),
    message: (key) => ({ id: `${id}-${key}-error`, children: error(key) }),
    goTo: (index) => {
      if (index >= 0 && index < current) move(index)
    },
  }

  return (
    <div className="step-form">
      <Steps items={steps} current={saved ? steps.length : current} onSelect={saved || pending ? undefined : move} />
      {saved ? (
        <div ref={doneRef} tabIndex={-1} className="step-form__done">
          <DoneBody render={renderDone} data={saved.data} restart={restart} />
        </div>
      ) : (
        <LoadingOverlay loading={pending} label={t('stepForm.submitting')}>
          <form
            ref={formRef}
            className="step-form__form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <h2 ref={titleRef} tabIndex={-1} className="step-form__title">
              <span className="step-form__progress">{t('stepForm.progress', { step: current + 1, total: steps.length })}</span>
              {step.title}
            </h2>
            {/* key 保证换步骤时重新挂载，两步相同位置的输入框不会共用内部状态 */}
            <StepBody key={current} render={step.render} form={form} />
            <div className="step-form__actions">
              {current > 0 ? (
                <Button type="button" variant="outline" onClick={() => move(current - 1)}>
                  {t('common.previous')}
                </Button>
              ) : null}
              <Button
                ref={submitRef}
                type="submit"
                onClick={(event) => {
                  // 双击「下一步」时第二下会落在同一位置的「提交」上，没核对就提交了，所以连击只算一次
                  if (event.detail > 1) event.preventDefault()
                }}
              >
                {isLast ? (submitLabel ?? t('common.submit')) : t('common.next')}
              </Button>
            </div>
          </form>
        </LoadingOverlay>
      )}
    </div>
  )
}

function StepBody<Values>({ render, form }: { render: FormStep<Values>['render']; form: StepFormApi<Values> }) {
  return render(form)
}

function DoneBody<Output>({ render, data, restart }: { render: (data: Output, restart: () => void) => React.ReactNode; data: Output; restart: () => void }) {
  return render(data, restart)
}
