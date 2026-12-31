'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRightIcon, PlusIcon, UsersIcon, WalletIcon } from 'lucide-react'

import { CopyButton } from '@/components/common/copy-button'
import { DescriptionList, Steps, Timeline } from '@/components/common/display'
import { FileUpload } from '@/components/common/file-upload'
import { FormActions, FormSection } from '@/components/common/form-section'
import { PageHeader } from '@/components/common/page-header'
import { PasswordInput, PasswordStrength } from '@/components/common/password-input'
import { StatCard, StatGrid } from '@/components/common/stat-card'
import { StatusBadge } from '@/components/common/status-badge'
import { TagInput } from '@/components/common/tag-input'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { formatCurrency } from '@/lib/format'

import { DemoBlock, DemoGrid } from './demo-block'
import { EditableTableDemo } from './editable-table-demo'
import { StepFormDemo } from './step-form-demo'
import { UploadQueueDemo } from './upload-queue-demo'

export function BusinessDemos() {
  const { t, locale } = useI18n()
  const [step, setStep] = useState(1)
  const [files, setFiles] = useState<File[]>([])
  const [tags, setTags] = useState<string[]>(['React', 'shadcn/ui'])
  const [password, setPassword] = useState('Admin@2026')

  return (
    <DemoGrid>
      <DemoBlock title="PageHeader" code="<PageHeader title eyebrow description actions />" layout="full" wide>
        <PageHeader
          eyebrow={t('nav.groups.business')}
          title={t('nav.users')}
          description={t('users.description')}
          actions={
            <Button>
              <PlusIcon data-icon="inline-start" />
              {t('users.create')}
            </Button>
          }
        />
      </DemoBlock>

      <DemoBlock title="StatCard / StatGrid" code={'<StatCard label value delta trend="up" />'} layout="full" wide>
        <StatGrid>
          <StatCard label={t('dashboard.stats.revenue')} value={formatCurrency(128400, locale)} icon={WalletIcon} delta="+12.5%" trend="up" hint={t('dashboard.vsLast')} />
          <StatCard label={t('nav.users')} value="2,345" icon={UsersIcon} delta="-3.1%" trend="down" hint={t('dashboard.vsLast')} />
          <StatCard label={t('common.loading')} value="" loading />
        </StatGrid>
      </DemoBlock>

      <DemoBlock title="StatusBadge" code={'<StatusBadge tone="success" pulse>Online</StatusBadge>'}>
        <StatusBadge tone="success" pulse>
          {t('showcase.demo.statusOnline')}
        </StatusBadge>
        <StatusBadge tone="warning">{t('showcase.demo.statusAway')}</StatusBadge>
        <StatusBadge tone="danger">{t('showcase.demo.alertErrorTitle')}</StatusBadge>
        <StatusBadge tone="info">{t('showcase.demo.beta')}</StatusBadge>
        <StatusBadge tone="neutral">{t('showcase.demo.draft')}</StatusBadge>
      </DemoBlock>

      <DemoBlock title="DataTable" code="<DataTable columns={columns} data={data} />">
        <Link href="/users" className={buttonVariants({ variant: 'outline' })}>
          {t('nav.users')}
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </DemoBlock>

      <EditableTableDemo />

      <DemoBlock title="ImportWizard" code="<ImportWizard fields={fields} onCheck={check} onImport={save} />">
        <Link href="/users/import" className={buttonVariants({ variant: 'outline' })}>
          {t('users.import.title')}
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </DemoBlock>

      <DemoBlock title="Steps" code="<Steps items={items} current={1} />" layout="stack" wide>
        <Steps
          current={step}
          items={(['s1', 's2', 's3'] as const).map((key) => ({
            title: t(`showcase.demo.steps.${key}`),
            description: t(`showcase.demo.stepsDesc.${key}`),
          }))}
        />
        <div className="demo__inline">
          <Button size="sm" variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            {t('table.prev')}
          </Button>
          <Button size="sm" disabled={step === 2} onClick={() => setStep((s) => s + 1)}>
            {t('table.next')}
          </Button>
        </div>
      </DemoBlock>

      <StepFormDemo />

      <DemoBlock title="Timeline" code="<Timeline items={items} />" layout="stack">
        <Timeline
          items={[
            { title: t('showcase.demo.timeline.t4'), time: '2026-10-12 09:20', tone: 'active' },
            { title: t('showcase.demo.timeline.t3'), time: '2026-10-11 18:02' },
            { title: t('showcase.demo.timeline.t2'), time: '2026-10-11 10:45' },
            { title: t('showcase.demo.timeline.t1'), time: '2026-10-11 10:44' },
          ]}
        />
      </DemoBlock>

      <DemoBlock title="DescriptionList" code="<DescriptionList items={items} />" layout="full">
        <DescriptionList
          items={[
            { label: t('showcase.demo.desc.orderNo'), value: 'SO-20261012-0098' },
            { label: t('showcase.demo.desc.customer'), value: '星河科技' },
            { label: t('showcase.demo.desc.amount'), value: formatCurrency(12800, locale) },
            { label: t('showcase.demo.desc.createdAt'), value: '2026-10-11 10:44' },
            { label: t('showcase.demo.desc.address'), value: t('showcase.demo.desc.addressValue'), span: 2 },
          ]}
        />
      </DemoBlock>

      <DemoBlock title="FileUpload" code="<FileUpload value={files} onChange={setFiles} multiple />" layout="full">
        <FileUpload value={files} onChange={setFiles} accept="image/png,image/jpeg,application/pdf" multiple />
      </DemoBlock>

      <UploadQueueDemo />

      <DemoBlock title="TagInput / PasswordInput" code="<TagInput value={tags} onChange={setTags} />" layout="stack">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="demo-tags">{t('showcase.demo.tags')}</FieldLabel>
            <TagInput id="demo-tags" value={tags} onChange={setTags} max={6} />
          </Field>
          <Field>
            <FieldLabel htmlFor="demo-password">{t('showcase.demo.password')}</FieldLabel>
            <PasswordInput id="demo-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            <PasswordStrength password={password} />
          </Field>
        </FieldGroup>
      </DemoBlock>

      <DemoBlock title="CopyButton" code={'<CopyButton value="sk_live_..." />'}>
        <code className="demo__secret">sk_live_51Hx••••••••3kQ</code>
        <CopyButton value="sk_live_51Hx_demo_3kQ" label={t('showcase.demo.copyText')} variant="outline" />
      </DemoBlock>

      <DemoBlock title="FormSection / FormActions" code="<FormSection title description>...</FormSection>" layout="full" wide>
        <form onSubmit={(event) => event.preventDefault()} className="demo__form">
          <FormSection title={t('settings.general.title')} description={t('settings.general.desc')}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="demo-ws">{t('settings.general.name')}</FieldLabel>
                <Input id="demo-ws" defaultValue="Acme Studio" />
              </Field>
            </FieldGroup>
          </FormSection>
          <FormActions>
            <Button type="button" variant="ghost">
              {t('common.cancel')}
            </Button>
            <Button type="submit">{t('common.save')}</Button>
          </FormActions>
        </form>
      </DemoBlock>
    </DemoGrid>
  )
}
