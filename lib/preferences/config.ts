/**
 * 界面偏好 Preferences
 * ------------------------------------------------------------------
 * 所有"可由用户调整的外观与布局选项"都在这里声明。
 * 偏好以 Cookie 持久化，服务端在根布局读取后直接写到 <html> 的 data-* 属性上，
 * 因此首屏即为正确主题/布局，不会出现闪烁。
 *
 * 主题明暗（light / dark / system）交给 next-themes 管理，不在此处。
 */

export const PREFERENCES_COOKIE = 'admin_prefs'
export const PREFERENCES_MAX_AGE = 60 * 60 * 24 * 365

export const locales = ['zh-CN', 'en-US'] as const
export const colorThemes = ['indigo', 'teal', 'pine', 'ochre', 'graphite'] as const
export const layoutModes = ['sidebar', 'topnav'] as const
export const sidebarVariants = ['sidebar', 'floating', 'inset'] as const
export const sidebarCollapsibles = ['icon', 'offcanvas'] as const
export const contentWidths = ['fluid', 'fixed'] as const
export const densities = ['comfortable', 'compact'] as const
export const radii = ['none', 'sm', 'md', 'lg'] as const
/** full：完整动效；reduced：仅保留必要的状态过渡（与系统「减少动态效果」叠加生效） */
export const motions = ['full', 'reduced'] as const

export type Locale = (typeof locales)[number]
export type ColorTheme = (typeof colorThemes)[number]
export type LayoutMode = (typeof layoutModes)[number]
export type SidebarVariant = (typeof sidebarVariants)[number]
export type SidebarCollapsible = (typeof sidebarCollapsibles)[number]
export type ContentWidth = (typeof contentWidths)[number]
export type Density = (typeof densities)[number]
export type Radius = (typeof radii)[number]
export type Motion = (typeof motions)[number]

export type Preferences = {
  locale: Locale
  colorTheme: ColorTheme
  layout: LayoutMode
  sidebarVariant: SidebarVariant
  sidebarCollapsible: SidebarCollapsible
  contentWidth: ContentWidth
  density: Density
  radius: Radius
  motion: Motion
}

export const defaultPreferences: Preferences = {
  locale: 'zh-CN',
  colorTheme: 'indigo',
  layout: 'sidebar',
  sidebarVariant: 'sidebar',
  sidebarCollapsible: 'icon',
  contentWidth: 'fixed',
  density: 'comfortable',
  radius: 'md',
  motion: 'full',
}

/** 主题色色板预览（仅用于偏好面板的色块展示，真实取值在 styles/themes/color-themes.css） */
export const colorThemeSwatches: Record<ColorTheme, string> = {
  indigo: 'oklch(0.46 0.12 245)',
  teal: 'oklch(0.52 0.09 195)',
  pine: 'oklch(0.5 0.1 155)',
  ochre: 'oklch(0.58 0.13 55)',
  graphite: 'oklch(0.32 0.01 255)',
}

const schema: { [K in keyof Preferences]: readonly Preferences[K][] } = {
  locale: locales,
  colorTheme: colorThemes,
  layout: layoutModes,
  sidebarVariant: sidebarVariants,
  sidebarCollapsible: sidebarCollapsibles,
  contentWidth: contentWidths,
  density: densities,
  radius: radii,
  motion: motions,
}

/** 解析并校验 Cookie：未知字段丢弃、非法值回退默认值，避免脏数据破坏布局 */
export function parsePreferences(raw: string | undefined | null): Preferences {
  if (!raw) return defaultPreferences
  try {
    const input = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>
    const result = { ...defaultPreferences }
    for (const key of Object.keys(schema) as (keyof Preferences)[]) {
      const value = input[key]
      if ((schema[key] as readonly unknown[]).includes(value)) {
        ;(result as Record<string, unknown>)[key] = value
      }
    }
    return result
  } catch {
    return defaultPreferences
  }
}

export function serializePreferences(prefs: Preferences) {
  return encodeURIComponent(JSON.stringify(prefs))
}

/** 写到 <html> 上的 data-* 属性，CSS 通过属性选择器响应 */
export function preferencesToDataset(prefs: Preferences) {
  return {
    'data-color-theme': prefs.colorTheme,
    'data-layout': prefs.layout,
    'data-density': prefs.density,
    'data-radius': prefs.radius,
    'data-content-width': prefs.contentWidth,
    'data-motion': prefs.motion,
  } as const
}
