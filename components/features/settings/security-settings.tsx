'use client'

import { InfoIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { FormSection } from '@/components/common/form-section'
import { useI18n } from '@/components/providers/preferences-provider'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

import type { SettingsPanelProps } from './settings-view'

export function SecuritySettings({ values, set, error, readOnly }: SettingsPanelProps) {
  const { t } = useI18n()
  const timeoutError = error('sessionTimeout')
  const ipError = error('ipAllowlist')
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <>
      <FormSection title={t('settings.security.title')} description={t('settings.security.desc')}>
        <FieldGroup>
          <Alert role="note">
            <InfoIcon />
            <AlertTitle>{t('settings.security.demoTitle')}</AlertTitle>
            <AlertDescription>{t('settings.security.demoDesc')}</AlertDescription>
          </Alert>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="sec-2fa">{t('settings.security.twoFactor')}</FieldLabel>
              <FieldDescription>{t('settings.security.twoFactorDesc')}</FieldDescription>
            </FieldContent>
            <Switch
              id="sec-2fa"
              name="twoFactor"
              disabled={readOnly}
              checked={values.twoFactor}
              onCheckedChange={(checked) => set('twoFactor', checked)}
            />
          </Field>
          <Field data-invalid={timeoutError ? true : undefined}>
            <FieldLabel htmlFor="sec-timeout">{t('settings.security.sessionTimeout')}</FieldLabel>
            <Input
              id="sec-timeout"
              name="sessionTimeout"
              disabled={readOnly}
              type="number"
              inputMode="numeric"
              min={5}
              max={1440}
              // 清空输入框时 valueAsNumber 是 NaN，由校验提示，不能直接交给 value
              value={Number.isNaN(values.sessionTimeout) ? '' : values.sessionTimeout}
              onChange={(event) => set('sessionTimeout', event.target.valueAsNumber)}
              className="settings__number"
              aria-invalid={timeoutError ? true : undefined}
              aria-describedby={timeoutError ? 'sec-timeout-error' : undefined}
            />
            <FieldError id="sec-timeout-error">{timeoutError}</FieldError>
          </Field>
          <Field data-invalid={ipError ? true : undefined}>
            <FieldLabel htmlFor="sec-ip">{t('settings.security.ipAllowlist')}</FieldLabel>
            <Textarea
              id="sec-ip"
              name="ipAllowlist"
              disabled={readOnly}
              rows={3}
              className="settings__mono"
              placeholder={t('settings.security.ipPlaceholder')}
              value={values.ipAllowlist}
              onChange={(event) => set('ipAllowlist', event.target.value)}
              aria-invalid={ipError ? true : undefined}
              aria-describedby={ipError ? 'sec-ip-error' : undefined}
            />
            <FieldError id="sec-ip-error">{ipError}</FieldError>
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
              disabled={readOnly}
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
                // 没有对应的接口，不能显示「已删除」
                toast.info(t('settings.security.deleteDemo'))
              }}
            />
          </AlertDescription>
        </Alert>
      </FormSection>
    </>
  )
}
