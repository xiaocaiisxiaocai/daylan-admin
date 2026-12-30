'use client'

import { ArrowLeftIcon } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'

import { PageHeader } from '@/components/common/page-header'
import { ImportWizard } from '@/components/data-table/import-wizard'
import { useI18n } from '@/components/providers/preferences-provider'
import { buttonVariants } from '@/components/ui/button'
import { useUserActions } from '@/hooks/use-users'
import type { MessageKey, Translate } from '@/lib/i18n'
import type { ImportField, ImportIssue } from '@/lib/import/rows'
import { DEPARTMENTS, USER_IMPORT_MAX, USER_ROLES, USER_STATUSES, userInputSchema, type UserInput } from '@/lib/users/schema'

/** schema 的错误信息是 i18n key，其他内容（如枚举不匹配的英文提示）不直接展示 */
const translate = (message: string, t: Translate) => t(message.startsWith('users.validation.') ? (message as MessageKey) : 'errors.invalid')

function getImportFields(t: Translate): ImportField[] {
  const validate = (key: keyof UserInput) => (value: string) => {
    const result = userInputSchema.shape[key].safeParse(value)
    return result.success ? undefined : translate(result.error.issues[0].message, t)
  }
  return [
    { key: 'name', header: t('users.fields.name'), type: 'text', required: true, aliases: ['姓名', '名字', '用户', '用户名', 'full name', 'user'], validate: validate('name'), example: t('users.import.exampleName'), width: 140 },
    { key: 'email', header: t('users.fields.email'), type: 'text', required: true, unique: true, aliases: ['邮箱', '电子邮箱', '邮件', 'e-mail', 'mail'], validate: validate('email'), example: 'name@company.com', width: 220 },
    { key: 'phone', header: t('users.fields.phone'), type: 'text', aliases: ['手机号', '手机', '电话', 'mobile'], validate: validate('phone'), example: '13800138000', width: 150 },
    {
      key: 'department',
      header: t('users.fields.department'),
      type: 'select',
      required: true,
      aliases: ['部门', 'team'],
      options: DEPARTMENTS.map((value) => ({ value, label: t(`users.departments.${value}`) })),
      example: t('users.departments.product'),
    },
    {
      // 没填时给最低权限，不能因为漏填就多给权限
      key: 'role',
      header: t('users.fields.role'),
      type: 'select',
      required: true,
      defaultValue: 'viewer',
      aliases: ['角色', '权限'],
      options: USER_ROLES.map((value) => ({ value, label: t(`users.roles.${value}`) })),
      example: t('users.roles.viewer'),
    },
    {
      key: 'status',
      header: t('users.fields.status'),
      type: 'select',
      required: true,
      defaultValue: 'invited',
      aliases: ['状态', '账号状态'],
      options: USER_STATUSES.map((value) => ({ value, label: t(`users.statuses.${value}`) })),
      example: t('users.statuses.invited'),
    },
    { key: 'bio', header: t('users.fields.bio'), type: 'text', aliases: ['备注', '说明', '简介', 'note', 'notes'], validate: validate('bio'), width: 200 },
  ]
}

export function UserImportView() {
  const { t } = useI18n()
  const { importMany } = useUserActions()
  const fields = useMemo(() => getImportFields(t), [t])
  const localize = (issues: ImportIssue[]) => issues.map((issue) => ({ ...issue, message: translate(issue.message, t) }))

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('users.title')}
        title={t('users.import.title')}
        description={t('users.import.description')}
        actions={
          <Link href="/users" className={buttonVariants({ variant: 'outline' })}>
            <ArrowLeftIcon data-icon="inline-start" />
            {t('users.import.back')}
          </Link>
        }
      />
      <ImportWizard
        fields={fields}
        fileName={t('users.title')}
        maxRows={USER_IMPORT_MAX}
        onCheck={async (records) => localize(await importMany(records, { dryRun: true }))}
        onImport={async (records) => localize(await importMany(records))}
        doneActions={
          <Link href="/users" className={buttonVariants()}>
            {t('users.import.view')}
          </Link>
        }
      />
    </div>
  )
}
