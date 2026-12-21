'use client'

import { ThemeProvider } from 'next-themes'
import { SWRConfig } from 'swr'

import { TooltipProvider } from '@/components/ui/tooltip'
import { fetcher } from '@/lib/api-client'
import type { Preferences } from '@/lib/preferences/config'

import { AppToaster } from './app-toaster'
import { PreferencesProvider } from './preferences-provider'

export function AppProviders({
  preferences,
  children,
}: {
  preferences: Preferences
  children: React.ReactNode
}) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <PreferencesProvider initialPreferences={preferences}>
        <SWRConfig value={{ fetcher, revalidateOnFocus: false, keepPreviousData: true }}>
          <TooltipProvider delay={300}>
            {children}
            <AppToaster />
          </TooltipProvider>
        </SWRConfig>
      </PreferencesProvider>
    </ThemeProvider>
  )
}
