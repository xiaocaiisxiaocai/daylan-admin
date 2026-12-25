import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'

import { AppProviders } from '@/components/providers/app-providers'
import { getI18n } from '@/lib/i18n/server'
import { preferencesToDataset } from '@/lib/preferences/config'
import { getPreferences } from '@/lib/preferences/server'
import './globals.css'

// 字体文件来自 npm 包，构建时不需要访问 Google Fonts；中文字体见 styles/theme.css
const geistSans = localFont({
  src: '../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-geist-sans',
})
const geistMono = localFont({
  src: '../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-geist-mono',
  // 默认用 Arial 模拟占位，与等宽字体差距太大
  adjustFontFallback: false,
  fallback: ['ui-monospace', 'monospace'],
})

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
      className={`${geistSans.variable} ${geistMono.variable} bg-background`}
      {...preferencesToDataset(preferences)}
    >
      <body>
        <AppProviders preferences={preferences}>{children}</AppProviders>
        {/* 统计脚本由 Vercel 平台提供，部署在其他地方时地址不存在，每页都会报 404 */}
        {process.env.VERCEL === '1' ? <Analytics /> : null}
      </body>
    </html>
  )
}
