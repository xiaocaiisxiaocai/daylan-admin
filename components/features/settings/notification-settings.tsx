'use client'

import { FormSection } from '@/components/common/form-section'
import { useI18n } from '@/components/providers/preferences-provider'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { NOTIFY_CHANNELS, type Settings } from '@/lib/settings/schema'

import type { SettingsPanelProps } from './settings-view'

const TOGGLES = [
  { key: 'email', field: 'notifyEmail' },
  { key: 'digest', field: 'notifyDigest' },
  { key: 'mentions', field: 'notifyMentions' },
] as const

export function NotificationSettings({ values, set, readOnly }: SettingsPanelProps) {
  const { t } = useI18n()

  return (
    <FormSection title={t('settings.notifications.title')} description={t('settings.notifications.desc')}>
      <FieldGroup>
        <FieldSet>
          <FieldLegend className="sr-only">{t('settings.notifications.title')}</FieldLegend>
          <FieldGroup>
            {TOGGLES.map(({ key, field }) => (
              <Field key={key} orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={`notify-${key}`}>{t(`settings.notifications.${key}`)}</FieldLabel>
                  <FieldDescription>{t(`settings.notifications.${key}Desc`)}</FieldDescription>
                </FieldContent>
                <Switch
                  id={`notify-${key}`}
                  name={field}
                  disabled={readOnly}
                  checked={values[field]}
                  onCheckedChange={(checked) => set(field, checked)}
                />
              </Field>
            ))}
          </FieldGroup>
        </FieldSet>

        <FieldSeparator />

        <Field>
          <FieldLabel>{t('settings.notifications.channel')}</FieldLabel>
          <ToggleGroup
            variant="outline"
            disabled={readOnly}
            value={[values.notifyChannel]}
            onValueChange={(next) => next[0] && set('notifyChannel', next[0] as Settings['notifyChannel'])}
            aria-label={t('settings.notifications.channel')}
          >
            {NOTIFY_CHANNELS.map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {t(`settings.notifications.channels.${value}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
      </FieldGroup>
    </FormSection>
  )
}
