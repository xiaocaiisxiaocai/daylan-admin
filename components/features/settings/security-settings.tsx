'use client'

import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { FormSection } from '@/components/common/form-section'
import { useI18n } from '@/components/providers/preferences-provider'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

export function SecuritySettings() {
  const { t } = useI18n()
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <>
      <FormSection title={t('settings.security.title')} description={t('settings.security.desc')}>
        <FieldGroup>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="sec-2fa">{t('settings.security.twoFactor')}</FieldLabel>
              <FieldDescription>{t('settings.security.twoFactorDesc')}</FieldDescription>
            </FieldContent>
            <Switch id="sec-2fa" name="twoFactor" />
          </Field>
          <Field>
            <FieldLabel htmlFor="sec-timeout">{t('settings.security.sessionTimeout')}</FieldLabel>
            <Input
              id="sec-timeout"
              name="sessionTimeout"
              type="number"
              inputMode="numeric"
              min={5}
              max={1440}
              defaultValue={120}
              className="settings__number"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="sec-ip">{t('settings.security.ipAllowlist')}</FieldLabel>
            <Textarea
              id="sec-ip"
              name="ipAllowlist"
              rows={3}
              className="settings__mono"
              placeholder={t('settings.security.ipPlaceholder')}
            />
          </Field>
        </FieldGroup>
      </FormSection>

      <FormSection title={t('settings.security.dangerTitle')}>
        <Alert variant="destructive">
          <AlertTitle>{t('settings.security.dangerTitle')}</AlertTitle>
          <AlertDescription>
            <p>{t('settings.security.dangerDesc')}</p>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="settings__danger-action"
              onClick={() => setConfirmOpen(true)}
            >
              {t('settings.security.deleteWorkspace')}
            </Button>
            <ConfirmDialog
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              title={t('settings.security.deleteWorkspace')}
              description={t('settings.security.dangerDesc')}
              confirmLabel={t('common.delete')}
              destructive
              onConfirm={() => {
                toast.success(t('showcase.demo.toastDeleted'))
              }}
            />
          </AlertDescription>
        </Alert>
      </FormSection>
    </>
  )
}
