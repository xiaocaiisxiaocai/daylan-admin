'use client'

import { CheckIcon } from 'lucide-react'

import { PageHeader } from '@/components/common/page-header'
import { useI18n, usePreferences } from '@/components/providers/preferences-provider'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { colorThemes, radii } from '@/lib/preferences/config'
import { cn } from '@/lib/utils'

const SEMANTIC_TOKENS = ['background', 'card', 'muted', 'primary', 'accent', 'success', 'warning', 'destructive'] as const
const SPACING_STEPS = [1, 2, 3, 4, 6, 8, 12] as const
const DURATIONS = ['instant', 'fast', 'base', 'slow'] as const
const TYPE_SCALE = ['display', 'section', 'body', 'caption'] as const

export function DesignSystemView() {
  const { t, messages } = useI18n()
  const { preferences, setPreference } = usePreferences()

  return (
    <div className="page">
      <PageHeader eyebrow={t('design.eyebrow')} title={t('design.title')} description={t('design.description')} />

      <Tabs defaultValue="tokens" className="design__tabs">
        <TabsList>
          <TabsTrigger value="tokens">{t('design.tabs.tokens')}</TabsTrigger>
          <TabsTrigger value="ui">{t('design.tabs.ui')}</TabsTrigger>
          <TabsTrigger value="interaction">{t('design.tabs.interaction')}</TabsTrigger>
        </TabsList>

        <TabsContent value="tokens" className="design__panel">
          <Card>
            <CardHeader>
              <CardTitle>{t('design.colors')}</CardTitle>
              <CardDescription>{t('design.colorsDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="design__stack">
              <ul className="design__themes" aria-label={t('prefs.colorTheme')}>
                {colorThemes.map((theme) => {
                  const active = preferences.colorTheme === theme
                  return (
                    <li key={theme}>
                      <button
                        type="button"
                        className="design__theme"
                        data-theme-swatch={theme}
                        aria-pressed={active}
                        onClick={() => setPreference('colorTheme', theme)}
                      >
                        <span className="design__theme-dot" aria-hidden="true">
                          {active ? <CheckIcon /> : null}
                        </span>
                        {t(`prefs.colors.${theme}`)}
                      </button>
                    </li>
                  )
                })}
              </ul>
              <ul className="design__swatches">
                {SEMANTIC_TOKENS.map((token) => (
                  <li key={token} className="design__swatch">
                    <span className="design__swatch-color" data-token={token} aria-hidden="true" />
                    <span className="design__swatch-name">{t(`design.tokenNames.${token}`)}</span>
                    <code className="design__swatch-var">--{token}</code>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="design__grid">
            <Card>
              <CardHeader>
                <CardTitle>{t('design.typography')}</CardTitle>
                <CardDescription>{t('design.typographyDesc')}</CardDescription>
              </CardHeader>
              <CardContent className="design__stack">
                {TYPE_SCALE.map((level) => (
                  <p key={level} className={cn('design__type', `design__type--${level}`)}>
                    {t(`design.type.${level}`)}
                  </p>
                ))}
                <p className="design__type design__type--numeric">
                  {t('design.type.numeric')} 1,234,567.89 / 0,001,111.00
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('design.radius')}</CardTitle>
                <CardDescription>{t('design.radiusDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="design__radii">
                  {radii.map((radius) => (
                    <li key={radius}>
                      <button
                        type="button"
                        className="design__radius"
                        data-radius-sample={radius}
                        aria-pressed={preferences.radius === radius}
                        onClick={() => setPreference('radius', radius)}
                      >
                        <span className="design__radius-box" aria-hidden="true" />
                        {t(`prefs.radii.${radius}`)}
                      </button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('design.spacing')}</CardTitle>
                <CardDescription>{t('design.spacingDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="design__spacing">
                  {SPACING_STEPS.map((step) => (
                    <li key={step} className="design__spacing-row">
                      <code className="design__spacing-label">{step * 4}px</code>
                      <span className="design__spacing-bar" data-step={step} aria-hidden="true" />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('design.motion')}</CardTitle>
                <CardDescription>{t('design.motionDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="design__motion">
                  {DURATIONS.map((duration) => (
                    <li key={duration} className="design__motion-row">
                      <span className="design__motion-track">
                        <span className="design__motion-dot" data-duration={duration} aria-hidden="true" />
                      </span>
                      <span className="design__motion-name">{t(`design.durations.${duration}`)}</span>
                      <code className="design__motion-var">--duration-{duration}</code>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="ui" className="design__panel">
          <RuleList rules={messages.design.rules.ui} />
        </TabsContent>

        <TabsContent value="interaction" className="design__panel">
          <RuleList rules={messages.design.rules.interaction} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function RuleList({ rules }: { rules: ReadonlyArray<{ title: string; body: string }> }) {
  return (
    <ol className="design__rules">
      {rules.map((rule) => (
        <li key={rule.title} className="design__rule">
          <h3 className="design__rule-title">{rule.title}</h3>
          <p className="design__rule-body">{rule.body}</p>
        </li>
      ))}
    </ol>
  )
}
