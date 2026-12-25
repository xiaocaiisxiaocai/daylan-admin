'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { startTransition, useEffect, useOptimistic, useRef, useState } from 'react'
import { toast } from 'sonner'

import { FormActions } from '@/components/common/form-section'
import { PageHeader } from '@/components/common/page-header'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { request } from '@/lib/api-client'
import { errorMessageKey } from '@/lib/error-message'
import type { MessageKey } from '@/lib/i18n'
import {
  findErrorTab,
  parseSettingsTab,
  settingsTabs,
  validateSettings,
  type Settings,
  type SettingsTab,
} from '@/lib/settings/schema'

import { GeneralSettings } from './general-settings'
import { NotificationSettings } from './notification-settings'
import { SecuritySettings } from './security-settings'

/** 各标签页共用的字段接口：值保存在 SettingsView，切换标签页不会丢失 */
export type SettingsPanelProps = {
  values: Settings
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void
  error: (key: keyof Settings) => string | undefined
}

export function SettingsView({ initial }: { initial: Settings }) {
  const { t } = useI18n()
  const router = useRouter()
  const pathname = usePathname()
  const [tab, setOptimisticTab] = useOptimistic(parseSettingsTab(useSearchParams().get('tab')))

  const [saved, setSaved] = useState(initial)
  const [values, setValues] = useState(initial)
  const [attempts, setAttempts] = useState(0)
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const focusInvalid = useRef(false)

  const errors = validateSettings(values)
  const dirty = JSON.stringify(values) !== JSON.stringify(saved)

  const panel: SettingsPanelProps = {
    values,
    set: (key, value) => setValues((prev) => ({ ...prev, [key]: value })),
    error: (key) => {
      // 提交过之后才显示错误；域名格式在输入时就提示
      const visible = attempts > 0 || (key === 'domain' && values.domain !== '')
      const message = errors[key]
      return visible && message ? t(message as MessageKey) : undefined
    },
  }

  // 标签页记录在地址栏里，可以分享、刷新后保持；导航完成前先乐观切换，点击后立即响应。
  // 不要换成 window.history.replaceState：之后只要调用过 router.refresh()（保存、切换语言），离开再返回就会一直停在加载中
  const selectTab = (next: SettingsTab) => {
    startTransition(() => {
      setOptimisticTab(next)
      router.replace(next === 'general' ? pathname : `${pathname}?tab=${next}`, { scroll: false })
    })
  }

  // 出错的字段可能在另一个标签页，要等它渲染出来才能聚焦
  useEffect(() => {
    if (!focusInvalid.current) return
    const field = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    if (!field) return
    focusInvalid.current = false
    field.focus()
  }, [attempts, tab])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    const errorTab = findErrorTab(errors, tab)
    if (errorTab) {
      focusInvalid.current = true
      setAttempts((count) => count + 1)
      if (errorTab !== tab) selectTab(errorTab)
      return
    }
    setSaving(true)
    try {
      const next = await request<Settings>('/api/settings', 'PUT', values)
      setSaved(next)
      // 保存期间又改动过的内容要保留
      setValues((current) => (current === values ? next : current))
      setAttempts(0)
      toast.success(t('settings.saved'))
      // 让路由缓存里的旧设置失效，否则离开后再返回会看到保存前的内容
      router.refresh()
    } catch (error) {
      toast.error(t(errorMessageKey(error)))
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setValues(saved)
    setAttempts(0)
  }

  return (
    <div className="page">
      <PageHeader eyebrow={t('settings.eyebrow')} title={t('settings.title')} description={t('settings.description')} />

      <form ref={formRef} onSubmit={handleSubmit} className="settings" noValidate>
        <Tabs value={tab} onValueChange={(next) => selectTab(next as SettingsTab)} className="settings__tabs">
          <TabsList variant="line">
            {settingsTabs.map((key) => (
              <TabsTrigger key={key} value={key}>
                {t(`settings.tabs.${key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="general" className="settings__panel">
            <GeneralSettings {...panel} />
          </TabsContent>
          <TabsContent value="notifications" className="settings__panel">
            <NotificationSettings {...panel} />
          </TabsContent>
          <TabsContent value="security" className="settings__panel">
            <SecuritySettings {...panel} />
          </TabsContent>
        </Tabs>

        <FormActions hint={dirty ? t('common.unsavedHint') : undefined}>
          <Button type="button" variant="ghost" disabled={saving || !dirty} onClick={handleReset}>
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
