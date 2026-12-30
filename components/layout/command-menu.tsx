'use client'

import { LanguagesIcon, MoonIcon, PlusIcon, SlidersHorizontalIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useRouter } from 'next/navigation'

import { useShell } from '@/components/layout/shell-context'
import { useI18n, usePreferences } from '@/components/providers/preferences-provider'
import { useConfirmLeave } from '@/components/providers/unsaved-changes'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { can } from '@/lib/auth/permissions'

export function CommandMenu() {
  const { role, navigation, commandOpen, setCommandOpen, setPreferencesOpen } = useShell()
  const { t, locale } = useI18n()
  const { setPreference } = usePreferences()
  const router = useRouter()
  const { confirmLeave } = useConfirmLeave()
  const { setTheme } = useTheme()

  const run = (action: () => void) => {
    setCommandOpen(false)
    action()
  }

  return (
    <CommandDialog
      open={commandOpen}
      onOpenChange={setCommandOpen}
      title={t('command.title')}
      description={t('command.description')}
    >
      <Command>
        <CommandInput placeholder={t('command.placeholder')} />
        <CommandList>
          <CommandEmpty>{t('command.empty')}</CommandEmpty>
          {navigation.map((group) => (
            <CommandGroup key={group.labelKey} heading={t(group.labelKey)}>
              {group.items.flatMap((item) => {
                const entries = [{ href: item.href, title: t(item.titleKey) }]
                for (const child of item.children ?? []) {
                  if (child.href !== item.href) {
                    entries.push({ href: child.href, title: `${t(item.titleKey)} / ${t(child.titleKey)}` })
                  }
                }
                return entries.map((entry) => (
                  <CommandItem
                    key={entry.href}
                    value={[entry.title, entry.href, ...(item.keywords ?? [])].join(' ')}
                    onSelect={() => run(() => confirmLeave(() => router.push(entry.href)))}
                  >
                    <item.icon />
                    {entry.title}
                  </CommandItem>
                ))
              })}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading={t('command.quickActions')}>
            {can(role, 'users:create') ? (
              <CommandItem value="create user 新建用户" onSelect={() => run(() => confirmLeave(() => router.push('/users?create=1')))}>
                <PlusIcon />
                {t('command.createUser')}
              </CommandItem>
            ) : null}
            <CommandItem value="preferences 偏好 布局 主题" onSelect={() => run(() => setPreferencesOpen(true))}>
              <SlidersHorizontalIcon />
              {t('command.openPreferences')}
            </CommandItem>
            <CommandItem
              value="language 语言 english 中文"
              onSelect={() => run(() => setPreference('locale', locale === 'zh-CN' ? 'en-US' : 'zh-CN'))}
            >
              <LanguagesIcon />
              {t('command.switchLanguage')}
            </CommandItem>
            <CommandItem value="light 浅色" onSelect={() => run(() => setTheme('light'))}>
              <SunIcon />
              {t('command.toLight')}
            </CommandItem>
            <CommandItem value="dark 深色" onSelect={() => run(() => setTheme('dark'))}>
              <MoonIcon />
              {t('command.toDark')}
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
