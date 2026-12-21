'use client'

import { useState } from 'react'

import { FormSection } from '@/components/common/form-section'
import { useI18n } from '@/components/providers/preferences-provider'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { localeLabels } from '@/lib/i18n'
import { locales } from '@/lib/preferences/config'

const TIMEZONES = [
  { value: 'Asia/Shanghai', label: '(UTC+08:00) Asia/Shanghai' },
  { value: 'Asia/Tokyo', label: '(UTC+09:00) Asia/Tokyo' },
  { value: 'Europe/London', label: '(UTC+00:00) Europe/London' },
  { value: 'America/New_York', label: '(UTC-05:00) America/New_York' },
]

const DOMAIN_PATTERN = /^[a-z0-9-]+$/

export function GeneralSettings() {
  const { t } = useI18n()
  const [domain, setDomain] = useState('acme')
  const domainInvalid = domain.length > 0 && !DOMAIN_PATTERN.test(domain)

  return (
    <FormSection title={t('settings.general.title')} description={t('settings.general.desc')}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="ws-name">{t('settings.general.name')}</FieldLabel>
          <Input id="ws-name" name="name" defaultValue="Acme Studio" required />
        </Field>

        <Field data-invalid={domainInvalid || undefined}>
          <FieldLabel htmlFor="ws-domain">{t('settings.general.domain')}</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>https://</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id="ws-domain"
              name="domain"
              value={domain}
              onChange={(event) => setDomain(event.target.value)}
              aria-invalid={domainInvalid || undefined}
              aria-describedby="ws-domain-hint"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>.admin.app</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          {domainInvalid ? (
            <FieldError id="ws-domain-hint">{t('settings.general.domainHint')}</FieldError>
          ) : (
            <FieldDescription id="ws-domain-hint">{t('settings.general.domainHint')}</FieldDescription>
          )}
        </Field>

        <div className="settings__row">
          <Field>
            <FieldLabel htmlFor="ws-timezone">{t('settings.general.timezone')}</FieldLabel>
            <Select name="timezone" defaultValue="Asia/Shanghai" items={TIMEZONES}>
              <SelectTrigger id="ws-timezone" className="settings__select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="ws-language">{t('settings.general.language')}</FieldLabel>
            <Select
              name="language"
              defaultValue="zh-CN"
              items={locales.map((value) => ({ value, label: localeLabels[value] }))}
            >
              <SelectTrigger id="ws-language" className="settings__select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {locales.map((value) => (
                    <SelectItem key={value} value={value}>
                      {localeLabels[value]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="ws-about">{t('settings.general.about')}</FieldLabel>
          <Textarea id="ws-about" name="about" rows={4} placeholder={t('settings.general.aboutPlaceholder')} />
        </Field>
      </FieldGroup>
    </FormSection>
  )
}
