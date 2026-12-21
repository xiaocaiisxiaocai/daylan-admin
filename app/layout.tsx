import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Noto_Sans_SC } from 'next/font/google'

import { AppProviders } from '@/components/providers/app-providers'
import { getI18n } from '@/lib/i18n/server'
import { preferencesToDataset } from '@/lib/preferences/config'
import { getPreferences } from '@/lib/preferences/server'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
// 中文字形量大，不预加载；Google 按 unicode-range 切片，浏览器只下载页面用到的字
const notoSansSc = Noto_Sans_SC({ variable: '--font-noto-sc', preload: false, display: 'swap' })

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return {
    title: {
      default: t('app.name'),
      template: `%s · ${t('app.name')}`,
    },
    description: t('app.description'),
    icons: {
      icon: [
        { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
        { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
        { url: '/icon.svg', type: 'image/svg+xml' },
      ],
      apple: '/apple-icon.png',
    },
  }
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // 允许内容延伸到刘海/圆角区域，配合 env(safe-area-inset-*) 留白
  viewportFit: 'cover',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8f9fb' },
    { media: '(prefers-color-scheme: dark)', color: '#16181d' },
  ],
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const preferences = await getPreferences()

  return (
    <html
      lang={preferences.locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${notoSansSc.variable} bg-background`}
      {...preferencesToDataset(preferences)}
    >
      <body>
        <AppProviders preferences={preferences}>{children}</AppProviders>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
