'use client'

import { useRouter } from 'next/navigation'
import { createContext, use, useCallback, useMemo, useState, useTransition } from 'react'

import { createTranslator, getMessages, type Messages, type Translate } from '@/lib/i18n'
import {
  defaultPreferences,
  PREFERENCES_COOKIE,
  PREFERENCES_MAX_AGE,
  preferencesToDataset,
  serializePreferences,
  type Locale,
  type Preferences,
} from '@/lib/preferences/config'

type PreferencesContextValue = {
  preferences: Preferences
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
  resetPreferences: () => void
  isPending: boolean
}

type I18nContextValue = {
  locale: Locale
  t: Translate
  messages: Messages
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)
const I18nContext = createContext<I18nContextValue | null>(null)

function persist(prefs: Preferences) {
  document.cookie = `${PREFERENCES_COOKIE}=${serializePreferences(prefs)}; path=/; max-age=${PREFERENCES_MAX_AGE}; samesite=lax`

  const root = document.documentElement
  for (const [attr, value] of Object.entries(preferencesToDataset(prefs))) {
    root.setAttribute(attr, value)
  }
  root.lang = prefs.locale
}

export function PreferencesProvider({
  initialPreferences,
  children,
}: {
  initialPreferences: Preferences
  children: React.ReactNode
}) {
  const router = useRouter()
  const [preferences, setPreferences] = useState(initialPreferences)
  const [isPending, startTransition] = useTransition()

  const commit = useCallback(
    (next: Preferences, previous: Preferences) => {
      setPreferences(next)
      persist(next)
      // 语言切换需要服务端组件（页面标题、元信息等）重新渲染
      if (next.locale !== previous.locale) {
        startTransition(() => router.refresh())
      }
    },
    [router],
  )

  const setPreference = useCallback<PreferencesContextValue['setPreference']>(
    (key, value) => {
      if (preferences[key] === value) return
      commit({ ...preferences, [key]: value }, preferences)
    },
    [commit, preferences],
  )

  const resetPreferences = useCallback(() => {
    commit(defaultPreferences, preferences)
  }, [commit, preferences])

  const preferencesValue = useMemo(
    () => ({ preferences, setPreference, resetPreferences, isPending }),
    [preferences, setPreference, resetPreferences, isPending],
  )

  const i18nValue = useMemo(
    () => ({
      locale: preferences.locale,
      t: createTranslator(preferences.locale),
      messages: getMessages(preferences.locale),
    }),
    [preferences.locale],
  )

  return (
    <PreferencesContext value={preferencesValue}>
      <I18nContext value={i18nValue}>{children}</I18nContext>
    </PreferencesContext>
  )
}

export function usePreferences() {
  const context = use(PreferencesContext)
  if (!context) throw new Error('usePreferences must be used within PreferencesProvider')
  return context
}

export function useI18n() {
  const context = use(I18nContext)
  if (!context) throw new Error('useI18n must be used within PreferencesProvider')
  return context
}
