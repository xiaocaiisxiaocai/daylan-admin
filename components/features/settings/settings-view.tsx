'use client'

import { useState } from 'react'
import { toast } from 'sonner'

import { FormActions } from '@/components/common/form-section'
import { PageHeader } from '@/components/common/page-header'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { GeneralSettings } from './general-settings'
import { NotificationSettings } from './notification-settings'
import { SecuritySettings } from './security-settings'

const TABS = ['general', 'notifications', 'security'] as const

export function SettingsView() {
  const { t } = useI18n()
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 700))
    setSaving(false)
    toast.success(t('settings.saved'))
  }

  return (
    <div className="page">
      <PageHeader eyebrow={t('settings.eyebrow')} title={t('settings.title')} description={t('settings.description')} />

      <form onSubmit={handleSubmit} className="settings">
        <Tabs defaultValue="general" className="settings__tabs">
          <TabsList variant="line">
            {TABS.map((tab) => (
              <TabsTrigger key={tab} value={tab}>
                {t(`settings.tabs.${tab}`)}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="general" className="settings__panel">
            <GeneralSettings />
          </TabsContent>
          <TabsContent value="notifications" className="settings__panel">
            <NotificationSettings />
          </TabsContent>
          <TabsContent value="security" className="settings__panel">
            <SecuritySettings />
          </TabsContent>
        </Tabs>

        <FormActions>
          <Button type="reset" variant="ghost" disabled={saving}>
            {t('common.reset')}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? <Spinner data-icon="inline-start" /> : null}
            {t('common.save')}
          </Button>
        </FormActions>
      </form>
    </div>
  )
}
