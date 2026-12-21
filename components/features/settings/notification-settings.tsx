'use client'

import { useState } from 'react'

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

const TOGGLES = ['email', 'digest', 'mentions'] as const
const CHANNELS = ['realtime', 'hourly', 'daily'] as const

export function NotificationSettings() {
  const { t } = useI18n()
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>('realtime')

  return (
    <FormSection title={t('settings.notifications.title')} description={t('settings.notifications.desc')}>
      <FieldGroup>
        <FieldSet>
          <FieldLegend className="sr-only">{t('settings.notifications.title')}</FieldLegend>
          <FieldGroup>
            {TOGGLES.map((key, index) => (
              <Field key={key} orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={`notify-${key}`}>{t(`settings.notifications.${key}`)}</FieldLabel>
                  <FieldDescription>{t(`settings.notifications.${key}Desc`)}</FieldDescription>
                </FieldContent>
                <Switch id={`notify-${key}`} name={`notify-${key}`} defaultChecked={index !== 1} />
              </Field>
            ))}
          </FieldGroup>
        </FieldSet>

        <FieldSeparator />

        <Field>
          <FieldLabel>{t('settings.notifications.channel')}</FieldLabel>
          <ToggleGroup
            variant="outline"
            value={[channel]}
            onValueChange={(next) => next[0] && setChannel(next[0] as (typeof CHANNELS)[number])}
            aria-label={t('settings.notifications.channel')}
          >
            {CHANNELS.map((value) => (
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
