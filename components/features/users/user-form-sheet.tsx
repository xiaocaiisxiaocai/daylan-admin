'use client'

import { useState } from 'react'
import { z } from 'zod'

import { ConflictAlert } from '@/components/common/conflict-alert'
import { useI18n } from '@/components/providers/preferences-provider'
import { useConfirmLeave, useUnsavedChanges } from '@/components/providers/unsaved-changes'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useFocusInvalid } from '@/hooks/use-focus-invalid'
import { ApiError, conflictOf } from '@/lib/api-client'
import { errorMessageKey } from '@/lib/error-message'
import type { MessageKey } from '@/lib/i18n'
import { dismissErrors, toastError } from '@/lib/toast'
import { DEPARTMENTS, USER_ROLES, USER_STATUSES, userInputSchema, type User, type UserInput } from '@/lib/users/schema'

type FieldErrors = Partial<Record<keyof UserInput, string>>

const EMPTY: UserInput = {
  name: '',
  email: '',
  phone: '',
  role: 'editor',
  status: 'invited',
  department: 'product',
  bio: '',
}

function toInput(user?: User | null): UserInput {
  if (!user) return EMPTY
  return {
    name: user.name,
    email: user.email,
    phone: user.phone ?? '',
    role: user.role,
    status: user.status,
    department: user.department,
    bio: user.bio ?? '',
  }
}

function validate(values: UserInput): FieldErrors {
  const result = userInputSchema.safeParse(values)
  if (result.success) return {}
  const flat = z.flattenError(result.error).fieldErrors as Record<string, string[] | undefined>
  return Object.fromEntries(Object.entries(flat).map(([key, messages]) => [key, messages?.[0]])) as FieldErrors
}

type UserFormSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  user?: User | null
  /** version 是编辑时看到的版本；新建时为 0，不使用 */
  onSubmit: (values: UserInput, version: number) => Promise<void>
}

export function UserFormSheet({ open, onOpenChange, user, onSubmit }: UserFormSheetProps) {
  const { t } = useI18n()
  const { confirmLeave, isAsking } = useConfirmLeave()
  const [pending, setPending] = useState(false)

  // Esc、点遮罩、右上角关闭、「取消」都走这里：保存中不关闭，有未保存的内容先询问
  const requestClose = () => {
    if (!pending && !isAsking()) confirmLeave(() => onOpenChange(false))
  }

  return (
    <Sheet open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
      <SheetContent className="sheet-form">
        <SheetHeader>
          <SheetTitle>{user ? t('users.editTitle') : t('users.createTitle')}</SheetTitle>
          <SheetDescription>{user ? t('users.editDesc') : t('users.createDesc')}</SheetDescription>
        </SheetHeader>
        {/* key 保证每次打开都以最新数据初始化表单 */}
        {open ? (
          <UserForm key={user?.id ?? 'new'} user={user} pending={pending} setPending={setPending} onSubmit={onSubmit} onCancel={requestClose} />
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function UserForm({
  user,
  pending,
  setPending,
  onSubmit,
  onCancel,
}: {
  user?: User | null
  pending: boolean
  setPending: (pending: boolean) => void
  onSubmit: UserFormSheetProps['onSubmit']
  onCancel: () => void
}) {
  const { t } = useI18n()
  const { formRef, focusInvalid } = useFocusInvalid()
  /** 编辑的起点：用来判断有没有改动，以及保存时带上版本号 */
  const [base, setBase] = useState(user)
  const [values, setValues] = useState<UserInput>(() => toInput(user))
  const [conflict, setConflict] = useState<User | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState<FieldErrors>({})

  useUnsavedChanges(JSON.stringify(values) !== JSON.stringify(toInput(base)))

  // 首次提交后才展示错误，之后随输入实时校验
  const errors: FieldErrors = submitted ? { ...validate(values), ...serverErrors } : serverErrors

  function set<K extends keyof UserInput>(key: K, value: UserInput[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
    // 整个键要删掉：留着 undefined 会在下面合并时盖住本地校验的错误
    if (serverErrors[key]) setServerErrors(({ [key]: _removed, ...rest }) => rest)
  }

  async function submit(version: number) {
    if (pending) return
    dismissErrors()
    setSubmitted(true)
    if (Object.keys(validate(values)).length) return focusInvalid()
    setPending(true)
    setConflict(null)
    try {
      await onSubmit(values, version)
    } catch (error) {
      const latest = conflictOf<User>(error)
      if (latest) {
        setConflict(latest)
      } else if (error instanceof ApiError && error.status === 409) {
        setServerErrors({ email: 'users.validation.emailTaken' })
        focusInvalid()
      } else {
        toastError(t(errorMessageKey(error)))
      }
    } finally {
      setPending(false)
    }
  }

  const err = (key: keyof UserInput) => (errors[key] ? t(errors[key] as MessageKey) : undefined)
  /** 把错误文案关联到输入框，读屏器聚焦时会一起播报 */
  const invalidProps = (key: keyof UserInput) => (err(key) ? { 'aria-invalid': true, 'aria-describedby': `user-${key}-error` } : {})

  return (
    <form
      ref={formRef}
      className="sheet-form__body"
      onSubmit={(event) => {
        event.preventDefault()
        void submit(base?.version ?? 0)
      }}
      noValidate
    >
      <div className="sheet-form__scroll">
        <FieldGroup>
          <Field data-invalid={Boolean(err('name'))}>
            <FieldLabel htmlFor="user-name">{t('users.fields.name')}</FieldLabel>
            <Input
              id="user-name"
              autoFocus
              value={values.name}
              placeholder={t('users.placeholders.name')}
              aria-required
              {...invalidProps('name')}
              onChange={(event) => set('name', event.target.value)}
            />
            <FieldError id="user-name-error">{err('name')}</FieldError>
          </Field>

          <Field data-invalid={Boolean(err('email'))}>
            <FieldLabel htmlFor="user-email">{t('users.fields.email')}</FieldLabel>
            <Input
              id="user-email"
              type="email"
              autoComplete="off"
              value={values.email}
              placeholder={t('users.placeholders.email')}
              aria-required
              {...invalidProps('email')}
              onChange={(event) => set('email', event.target.value)}
            />
            <FieldError id="user-email-error">{err('email')}</FieldError>
          </Field>

          <Field data-invalid={Boolean(err('phone'))}>
            <FieldLabel htmlFor="user-phone">
              {t('users.fields.phone')}
              <span className="field-optional">{t('common.optional')}</span>
            </FieldLabel>
            <Input
              id="user-phone"
              inputMode="numeric"
              value={values.phone}
              placeholder={t('users.placeholders.phone')}
              {...invalidProps('phone')}
              onChange={(event) => set('phone', event.target.value)}
            />
            <FieldError id="user-phone-error">{err('phone')}</FieldError>
          </Field>

          <div className="sheet-form__row">
            <Field>
              <FieldLabel htmlFor="user-department">{t('users.fields.department')}</FieldLabel>
              <Select
                value={values.department}
                onValueChange={(value) => value && set('department', value as UserInput['department'])}
                items={DEPARTMENTS.map((d) => ({ value: d, label: t(`users.departments.${d}`) }))}
              >
                <SelectTrigger id="user-department">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {DEPARTMENTS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {t(`users.departments.${d}`)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="user-status">{t('users.fields.status')}</FieldLabel>
              <Select
                value={values.status}
                onValueChange={(value) => value && set('status', value as UserInput['status'])}
                items={USER_STATUSES.map((s) => ({ value: s, label: t(`users.statuses.${s}`) }))}
              >
                <SelectTrigger id="user-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {USER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`users.statuses.${s}`)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <FieldSet>
            <FieldLegend variant="label">{t('users.fields.role')}</FieldLegend>
            <RadioGroup value={values.role} onValueChange={(value) => set('role', value as UserInput['role'])}>
              {USER_ROLES.map((role) => (
                <Field key={role} orientation="horizontal">
                  <RadioGroupItem value={role} id={`role-${role}`} />
                  <FieldLabel htmlFor={`role-${role}`} className="role-option">
                    <span>{t(`users.roles.${role}`)}</span>
                    <FieldDescription>{t(`users.roleDesc.${role}`)}</FieldDescription>
                  </FieldLabel>
                </Field>
              ))}
            </RadioGroup>
          </FieldSet>

          <Field data-invalid={Boolean(err('bio'))}>
            <FieldLabel htmlFor="user-bio">
              {t('users.fields.bio')}
              <span className="field-optional">{t('common.optional')}</span>
            </FieldLabel>
            <Textarea
              id="user-bio"
              rows={3}
              value={values.bio}
              placeholder={t('users.placeholders.bio')}
              {...invalidProps('bio')}
              onChange={(event) => set('bio', event.target.value)}
            />
            <FieldDescription className="field-counter">{(values.bio ?? '').length} / 200</FieldDescription>
            <FieldError id="user-bio-error">{err('bio')}</FieldError>
          </Field>
        </FieldGroup>
      </div>

      {conflict ? (
        <div className="sheet-form__notice">
          <ConflictAlert
            pending={pending}
            onReload={() => {
              setBase(conflict)
              setValues(toInput(conflict))
              setServerErrors({})
              setConflict(null)
            }}
            onOverwrite={() => void submit(conflict.version)}
          />
        </div>
      ) : null}

      <SheetFooter className="sheet-form__footer">
        <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {pending ? t('common.saving') : user ? t('common.saveChanges') : t('users.create')}
        </Button>
      </SheetFooter>
    </form>
  )
}
