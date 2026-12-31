'use client'

import { useId, useState } from 'react'

import { Result } from '@/components/advanced/result'
import { DatePicker } from '@/components/common/date-picker'
import { DescriptionList } from '@/components/common/display'
import { StepForm, type FormStep, type StepFormApi } from '@/components/common/step-form'
import { OptionCards } from '@/components/form-controls/option-cards'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { formatDate } from '@/lib/format'
import { CONTRACTS, EMPTY_ONBOARDING, onboardingSchema, type Onboarding, type OnboardingDraft } from '@/lib/showcase/onboarding'
import { DEPARTMENTS, type Department } from '@/lib/users/schema'

import { DemoBlock } from './demo-block'

type Form = { form: StepFormApi<OnboardingDraft> }

export function StepFormDemo() {
  const { t } = useI18n()
  const id = useId()
  const [offline, setOffline] = useState(false)

  const steps: FormStep<OnboardingDraft>[] = [
    { title: t('stepForm.demo.basic'), description: t('stepForm.demo.basicDesc'), fields: ['name', 'email', 'phone'], render: (form) => <BasicStep form={form} /> },
    {
      title: t('stepForm.demo.job'),
      description: t('stepForm.demo.jobDesc'),
      fields: ['department', 'startDate', 'contract', 'endDate'],
      render: (form) => <JobStep form={form} />,
    },
    { title: t('stepForm.demo.review'), description: t('stepForm.demo.reviewDesc'), fields: ['agree'], render: (form) => <ReviewStep form={form} /> },
  ]

  /** 模拟接口：真实项目里换成 apiFetch，409 时返回对应字段的错误 */
  async function create(data: Onboarding) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    if (offline) throw new TypeError('Simulated network error')
    if (data.email === 'taken@example.com') return { email: 'users.validation.emailTaken' as const }
  }

  return (
    <DemoBlock title="StepForm" code="<StepForm schema={schema} initialValues={draft} steps={steps} onSubmit={save} renderDone={done} />" layout="stack" wide>
      <div className="control-states__toolbar">
        <div className="control-states__switch">
          <Switch id={`${id}-offline`} checked={offline} onCheckedChange={setOffline} />
          <Label htmlFor={`${id}-offline`}>{t('stepForm.demo.offline')}</Label>
        </div>
      </div>
      <StepForm
        schema={onboardingSchema}
        initialValues={EMPTY_ONBOARDING}
        steps={steps}
        onSubmit={create}
        submitLabel={t('stepForm.demo.submit')}
        renderDone={(data, restart) => (
          <Result
            status="success"
            compact
            title={t('stepForm.demo.doneTitle', { name: data.name })}
            description={t('stepForm.demo.doneDesc')}
            actions={
              <Button variant="outline" onClick={restart}>
                {t('stepForm.demo.again')}
              </Button>
            }
          />
        )}
      />
    </DemoBlock>
  )
}

function BasicStep({ form }: Form) {
  const { t } = useI18n()
  const { values, set, error, control, message } = form
  return (
    <FieldGroup>
      <div className="sheet-form__row">
        <Field data-invalid={Boolean(error('name'))}>
          <FieldLabel htmlFor={control('name').id}>{t('users.fields.name')}</FieldLabel>
          <Input {...control('name')} autoComplete="off" aria-required value={values.name} placeholder={t('users.placeholders.name')} onChange={(event) => set('name', event.target.value)} />
          <FieldError {...message('name')} />
        </Field>
        <Field data-invalid={Boolean(error('phone'))}>
          <FieldLabel htmlFor={control('phone').id}>
            {t('users.fields.phone')}
            <span className="field-optional">{t('common.optional')}</span>
          </FieldLabel>
          <Input {...control('phone')} inputMode="numeric" autoComplete="off" value={values.phone} placeholder={t('users.placeholders.phone')} onChange={(event) => set('phone', event.target.value)} />
          <FieldError {...message('phone')} />
        </Field>
      </div>
      <Field data-invalid={Boolean(error('email'))}>
        <FieldLabel htmlFor={control('email').id}>{t('users.fields.email')}</FieldLabel>
        <Input
          {...control('email')}
          type="email"
          autoComplete="off"
          aria-required
          value={values.email}
          placeholder={t('users.placeholders.email')}
          onChange={(event) => set('email', event.target.value)}
        />
        <FieldDescription>{t('stepForm.demo.emailHint')}</FieldDescription>
        <FieldError {...message('email')} />
      </Field>
    </FieldGroup>
  )
}

function JobStep({ form }: Form) {
  const { t } = useI18n()
  const { values, set, error, control, message } = form
  return (
    <FieldGroup>
      <div className="sheet-form__row">
        <Field data-invalid={Boolean(error('department'))}>
          <FieldLabel htmlFor={control('department').id}>{t('users.fields.department')}</FieldLabel>
          <Select
            value={values.department || null}
            onValueChange={(value) => value && set('department', value as Department)}
            items={DEPARTMENTS.map((item) => ({ value: item, label: t(`users.departments.${item}`) }))}
          >
            <SelectTrigger {...control('department')}>
              <SelectValue placeholder={t('common.selectPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {DEPARTMENTS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {t(`users.departments.${item}`)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldError {...message('department')} />
        </Field>
        <Field data-invalid={Boolean(error('startDate'))}>
          <FieldLabel htmlFor={control('startDate').id}>{t('stepForm.demo.startDate')}</FieldLabel>
          <DatePicker {...control('startDate')} value={values.startDate} onChange={(date) => set('startDate', date)} />
          <FieldError {...message('startDate')} />
        </Field>
      </div>
      <FieldSet>
        <FieldLegend variant="label">{t('stepForm.demo.contract')}</FieldLegend>
        <OptionCards
          aria-label={t('stepForm.demo.contract')}
          value={values.contract}
          onChange={(contract) => {
            set('contract', contract)
            // 全职没有结束日期，隐藏的字段不能带着旧值提交
            if (contract === 'fullTime') set('endDate', undefined)
          }}
          options={CONTRACTS.map((item) => ({ value: item, title: t(`stepForm.demo.${item}`), description: t(`stepForm.demo.${item}Desc`) }))}
        />
      </FieldSet>
      {values.contract === 'intern' ? (
        <Field data-invalid={Boolean(error('endDate'))}>
          <FieldLabel htmlFor={control('endDate').id}>{t('stepForm.demo.endDate')}</FieldLabel>
          <DatePicker {...control('endDate')} value={values.endDate} onChange={(date) => set('endDate', date)} />
          <FieldError {...message('endDate')} />
        </Field>
      ) : null}
    </FieldGroup>
  )
}

function ReviewStep({ form }: Form) {
  const { t, locale } = useI18n()
  const { values, set, error, control, message, goTo } = form
  const edit = (step: number, name: string) => (
    <Button type="button" variant="outline" size="sm" onClick={() => goTo(step)}>
      {t('common.edit')} {name}
    </Button>
  )
  const date = (value?: Date) => (value ? formatDate(value, locale) : '—')
  return (
    <FieldGroup>
      <DescriptionList
        items={[
          { label: t('users.fields.name'), value: values.name },
          { label: t('users.fields.phone'), value: values.phone || '—' },
          { label: t('users.fields.email'), value: values.email, span: 2 },
          { label: t('users.fields.department'), value: values.department ? t(`users.departments.${values.department}`) : '—' },
          { label: t('stepForm.demo.contract'), value: t(`stepForm.demo.${values.contract}`) },
          { label: t('stepForm.demo.startDate'), value: date(values.startDate) },
          ...(values.contract === 'intern' ? [{ label: t('stepForm.demo.endDate'), value: date(values.endDate) }] : []),
        ]}
      />
      <div className="demo__inline">
        {edit(0, t('stepForm.demo.basic'))}
        {edit(1, t('stepForm.demo.job'))}
      </div>
      <Field data-invalid={Boolean(error('agree'))}>
        <Field orientation="horizontal">
          <Checkbox {...control('agree')} checked={values.agree} onCheckedChange={(checked) => set('agree', checked)} />
          <FieldLabel htmlFor={control('agree').id}>{t('stepForm.demo.agree')}</FieldLabel>
        </Field>
        <FieldError {...message('agree')} />
      </Field>
    </FieldGroup>
  )
}
