'use client'

import { MonitorIcon, MoonIcon, RotateCcwIcon, SunIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'

import { useShell } from '@/components/layout/shell-context'
import { useI18n, usePreferences } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { FieldDescription, FieldGroup, FieldLegend, FieldSeparator, FieldSet } from '@/components/ui/field'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { localeLabels } from '@/lib/i18n'
import {
  colorThemes,
  colorThemeSwatches,
  contentWidths,
  densities,
  layoutModes,
  locales,
  motions,
  radii,
  sidebarCollapsibles,
  sidebarVariants,
} from '@/lib/preferences/config'

type Option<T extends string> = { value: T; label: React.ReactNode; title?: string }

function OptionGroup<T extends string>({
  legend,
  value,
  options,
  onChange,
  disabled,
  hint,
  className,
}: {
  legend: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  disabled?: boolean
  hint?: string
  className?: string
}) {
  return (
    <FieldSet data-disabled={disabled || undefined} className="prefs__set">
      <FieldLegend variant="label">{legend}</FieldLegend>
      <ToggleGroup
        variant="outline"
        size="sm"
        value={[value]}
        disabled={disabled}
        onValueChange={(next) => {
          const selected = next[0] as T | undefined
          if (selected) onChange(selected)
        }}
        className={className ?? 'prefs__options'}
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            aria-label={option.title}
            className="prefs__option"
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
    </FieldSet>
  )
}

export function PreferencesPanel() {
  const { preferencesOpen, setPreferencesOpen } = useShell()
  const { preferences, setPreference, resetPreferences } = usePreferences()
  const { t } = useI18n()
  const { theme, setTheme } = useTheme()
  const isTopnav = preferences.layout === 'topnav'

  return (
    <Sheet open={preferencesOpen} onOpenChange={setPreferencesOpen}>
      <SheetContent side="right" className="prefs">
        <SheetHeader>
          <SheetTitle>{t('prefs.title')}</SheetTitle>
          <SheetDescription>{t('prefs.description')}</SheetDescription>
        </SheetHeader>

        <ScrollArea className="prefs__scroll">
          <FieldGroup className="prefs__body">
            <p className="prefs__section">{t('prefs.appearance')}</p>

            <OptionGroup
              legend={t('prefs.mode')}
              value={(theme ?? 'system') as 'light' | 'dark' | 'system'}
              onChange={setTheme}
              options={[
                { value: 'light', label: <><SunIcon data-icon="inline-start" />{t('theme.light')}</> },
                { value: 'dark', label: <><MoonIcon data-icon="inline-start" />{t('theme.dark')}</> },
                { value: 'system', label: <><MonitorIcon data-icon="inline-start" />{t('theme.system')}</> },
              ]}
            />

            <OptionGroup
              legend={t('prefs.colorTheme')}
              value={preferences.colorTheme}
              onChange={(value) => setPreference('colorTheme', value)}
              className="prefs__swatches"
              options={colorThemes.map((value) => ({
                value,
                title: t(`prefs.colors.${value}`),
                label: (
                  <span className="prefs__swatch">
                    <span
                      className="prefs__swatch-dot"
                      style={{ '--swatch': colorThemeSwatches[value] } as React.CSSProperties}
                      aria-hidden="true"
                    />
                    {t(`prefs.colors.${value}`)}
                  </span>
                ),
              }))}
            />

            <OptionGroup
              legend={t('prefs.radius')}
              value={preferences.radius}
              onChange={(value) => setPreference('radius', value)}
              options={radii.map((value) => ({ value, label: t(`prefs.radii.${value}`) }))}
            />

            <FieldSeparator />
            <p className="prefs__section">{t('prefs.layoutSection')}</p>

            <OptionGroup
              legend={t('prefs.layout')}
              value={preferences.layout}
              onChange={(value) => setPreference('layout', value)}
              className="prefs__layouts"
              options={layoutModes.map((value) => ({
                value,
                title: t(`prefs.layouts.${value}`),
                label: (
                  <span className="layout-thumb" data-kind={value}>
                    <span className="layout-thumb__frame" aria-hidden="true">
                      <span className="layout-thumb__nav" />
                      <span className="layout-thumb__content" />
                    </span>
                    {t(`prefs.layouts.${value}`)}
                  </span>
                ),
              }))}
            />

            <OptionGroup
              legend={t('prefs.sidebarVariant')}
              value={preferences.sidebarVariant}
              onChange={(value) => setPreference('sidebarVariant', value)}
              disabled={isTopnav}
              hint={isTopnav ? t('prefs.sidebarOnlyHint') : undefined}
              options={sidebarVariants.map((value) => ({ value, label: t(`prefs.sidebarVariants.${value}`) }))}
            />

            <OptionGroup
              legend={t('prefs.sidebarCollapsible')}
              value={preferences.sidebarCollapsible}
              onChange={(value) => setPreference('sidebarCollapsible', value)}
              disabled={isTopnav}
              options={sidebarCollapsibles.map((value) => ({ value, label: t(`prefs.collapsibles.${value}`) }))}
            />

            <OptionGroup
              legend={t('prefs.contentWidth')}
              value={preferences.contentWidth}
              onChange={(value) => setPreference('contentWidth', value)}
              options={contentWidths.map((value) => ({ value, label: t(`prefs.widths.${value}`) }))}
            />

            <OptionGroup
              legend={t('prefs.density')}
              value={preferences.density}
              onChange={(value) => setPreference('density', value)}
              options={densities.map((value) => ({ value, label: t(`prefs.densities.${value}`) }))}
            />

            <OptionGroup
              legend={t('prefs.motion')}
              value={preferences.motion}
              onChange={(value) => setPreference('motion', value)}
              options={motions.map((value) => ({ value, label: t(`prefs.motions.${value}`) }))}
              hint={t('prefs.motionHint')}
            />

            <FieldSeparator />

            <OptionGroup
              legend={t('prefs.language')}
              value={preferences.locale}
              onChange={(value) => setPreference('locale', value)}
              options={locales.map((value) => ({ value, label: localeLabels[value] }))}
            />
          </FieldGroup>
        </ScrollArea>

        <SheetFooter>
          <Button
            variant="outline"
            onClick={() => {
              resetPreferences()
              setTheme('system')
              toast.success(t('prefs.resetDone'))
            }}
          >
            <RotateCcwIcon data-icon="inline-start" />
            {t('prefs.reset')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
