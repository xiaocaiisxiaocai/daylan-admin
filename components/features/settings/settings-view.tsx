'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { startTransition, useOptimistic, useState } from 'react'
import { toast } from 'sonner'

import { ConflictAlert } from '@/components/common/conflict-alert'
import { FormActions } from '@/components/common/form-section'
import { PageHeader } from '@/components/common/page-header'
import { useCan } from '@/components/layout/shell-context'
import { useI18n } from '@/components/providers/preferences-provider'
import { useUnsavedChanges } from '@/components/providers/unsaved-changes'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFocusInvalid } from '@/hooks/use-focus-invalid'
import { conflictOf, request } from '@/lib/api-client'
import { errorMessageKey } from '@/lib/error-message'
import type { MessageKey } from '@/lib/i18n'
import {
  findErrorTab,
  parseSettingsTab,
  settingsTabs,
  validateSettings,
  type SavedSettings,
  type Settings,
  type SettingsTab,
} from '@/lib/settings/schema'
import { dismissErrors, toastError } from '@/lib/toast'
import { ifMatch } from '@/lib/versioning'

import { GeneralSettings } from './general-settings'
import { NotificationSettings } from './notification-settings'
import { SecuritySettings } from './security-settings'

/** 各标签页共用的字段接口：值保存在 SettingsView，切换标签页不会丢失 */
export type SettingsPanelProps = {
  values: Settings
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void
  error: (key: keyof Settings) => string | undefined
  /** 只有查看权限：控件禁用，也不显示保存按钮 */
  readOnly: boolean
}

const split = ({ version, ...settings }: SavedSettings): { version: number; settings: Settings } => ({ version, settings })

export function SettingsView({ initial }: { initial: SavedSettings }) {
  const { t } = useI18n()
  const router = useRouter()
  const pathname = usePathname()
  const [tab, setOptimisticTab] = useOptimistic(parseSettingsTab(useSearchParams().get('tab')))

  const readOnly = !useCan()('settings:update')
  const [saved, setSaved] = useState(() => split(initial))
  const [values, setValues] = useState(saved.settings)
  const [conflict, setConflict] = useState<SavedSettings | null>(null)
  const [attempts, setAttempts] = useState(0)
  const [saving, setSaving] = useState(false)
  const { formRef, focusInvalid } = useFocusInvalid()

  const errors = validateSettings(values)
  const dirty = JSON.stringify(values) !== JSON.stringify(saved.settings)
  useUnsavedChanges(dirty)

  const panel: SettingsPanelProps = {
    values,
    set: (key, value) => setValues((prev) => ({ ...prev, [key]: value })),
    error: (key) => {
      // 提交过之后才显示错误；域名格式在输入时就提示
      const visible = attempts > 0 || (key === 'domain' && values.domain !== '')
      const message = errors[key]
      return visible && message ? t(message as MessageKey) : undefined
    },
    readOnly,
  }

  // 标签页记录在地址栏里，可以分享、刷新后保持；导航完成前先乐观切换，点击后立即响应。
  // 不要换成 window.history.replaceState：之后只要调用过 router.refresh()（保存、切换语言），离开再返回就会一直停在加载中
  const selectTab = (next: SettingsTab) => {
    startTransition(() => {
      setOptimisticTab(next)
      router.replace(next === 'general' ? pathname : `${pathname}?tab=${next}`, { scroll: false })
    })
  }

  const load = (current: SavedSettings) => {
    const next = split(current)
    setSaved(next)
    setValues(next.settings)
    setAttempts(0)
    setConflict(null)
  }

  const submit = async (version: number) => {
    if (saving || readOnly) return
    dismissErrors()
    const errorTab = findErrorTab(errors, tab)
    if (errorTab) {
      focusInvalid()
      setAttempts((count) => count + 1)
      if (errorTab !== tab) selectTab(errorTab)
      return
    }
    setSaving(true)
    setConflict(null)
    try {
      const next = split(await request<SavedSettings>('/api/settings', 'PUT', values, ifMatch(version)))
      setSaved(next)
      // 保存期间又改动过的内容要保留
      setValues((current) => (current === values ? next.settings : current))
      setAttempts(0)
      toast.success(t('settings.saved'))
      // 让路由缓存里的旧设置失效，否则离开后再返回会看到保存前的内容
      router.refresh()
    } catch (error) {
      const latest = conflictOf<SavedSettings>(error)
      if (latest) setConflict(latest)
      else toastError(t(errorMessageKey(error)))
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setValues(saved.settings)
    setAttempts(0)
    setConflict(null)
  }

  return (
    <div className="page">
      <PageHeader eyebrow={t('settings.eyebrow')} title={t('settings.title')} description={t('settings.description')} />

      <form
        ref={formRef}
        onSubmit={(event) => {
          event.preventDefault()
          void submit(saved.version)
        }}
        className="settings"
        noValidate
      >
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

        {conflict ? <ConflictAlert pending={saving} onReload={() => load(conflict)} onOverwrite={() => void submit(conflict.version)} /> : null}

        {readOnly ? (
          <p className="settings__readonly">{t('common.readOnly')}</p>
        ) : (
          <FormActions hint={dirty ? t('common.unsavedHint') : undefined}>
            <Button type="button" variant="ghost" disabled={saving || !dirty} onClick={handleReset}>
              {t('common.reset')}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Spinner data-icon="inline-start" /> : null}
              {t('common.save')}
            </Button>
          </FormActions>
        )}
      </form>
    </div>
  )
}
