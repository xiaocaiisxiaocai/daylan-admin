'use client'

import { LanguagesIcon } from 'lucide-react'

import { useI18n, usePreferences } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { localeLabels } from '@/lib/i18n'
import { locales, type Locale } from '@/lib/preferences/config'

export function LanguageSwitcher() {
  const { t, locale } = useI18n()
  const { setPreference } = usePreferences()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('header.language')} />}>
        <LanguagesIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="theme-toggle__menu">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('header.language')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={locale} onValueChange={(value) => setPreference('locale', value as Locale)}>
            {locales.map((item) => (
              <DropdownMenuRadioItem key={item} value={item} lang={item}>
                {localeLabels[item]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
