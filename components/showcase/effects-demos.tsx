'use client'

import { PartyPopperIcon, RotateCcwIcon } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'

import { AnimatedNumber } from '@/components/common/animated-number'
import { ConstellationCanvas, WaveLines } from '@/components/effects/canvas-effects'
import { burstConfetti } from '@/components/effects/confetti'
import { SpotlightCard, TiltCard, Typewriter } from '@/components/effects/interactive-effects'
import {
  BarChart3D,
  DataGlobe,
  ModelViewer,
  ParticleField,
  type Bar3DDatum,
  type GlobeCity,
  type ModelFinish,
  type ModelShape,
} from '@/components/effects/three'
import { useThemeColors } from '@/components/effects/use-theme-colors'
import { useI18n } from '@/components/providers/preferences-provider'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatNumber } from '@/lib/format'

import { DemoBlock, DemoGrid } from './demo-block'

const CITIES: GlobeCity[] = [
  { name: 'Shanghai', lat: 31.23, lng: 121.47 },
  { name: 'Beijing', lat: 39.9, lng: 116.4 },
  { name: 'Singapore', lat: 1.35, lng: 103.82 },
  { name: 'Tokyo', lat: 35.68, lng: 139.69 },
  { name: 'San Francisco', lat: 37.77, lng: -122.42 },
  { name: 'London', lat: 51.51, lng: -0.13 },
  { name: 'Frankfurt', lat: 50.11, lng: 8.68 },
]

const ROUTES = [
  { from: 'Shanghai', to: 'San Francisco' },
  { from: 'Shanghai', to: 'Singapore' },
  { from: 'Beijing', to: 'Frankfurt' },
  { from: 'Tokyo', to: 'San Francisco' },
  { from: 'Singapore', to: 'London' },
  { from: 'Frankfurt', to: 'London' },
]

const SHAPES: ModelShape[] = ['knot', 'icosahedron', 'torus']
const FINISHES: ModelFinish[] = ['glossy', 'matte', 'wireframe']

export function EffectsDemos() {
  const { t, locale, messages } = useI18n()
  const fx = messages.effects
  const colors = useThemeColors()
  const [shape, setShape] = useState<ModelShape>('knot')
  const [finish, setFinish] = useState<ModelFinish>('glossy')
  const [replayKey, setReplayKey] = useState(0)
  const [shaking, setShaking] = useState(false)
  const confettiButton = useRef<HTMLButtonElement>(null)

  const bars = useMemo<Bar3DDatum[]>(() => {
    const data: Bar3DDatum[] = []
    fx.slots.forEach((slot, row) => {
      fx.weekdays.forEach((day, col) => {
        const weekend = col >= 5 ? 1.35 : 1
        const peak = row === 2 ? 1.6 : row === 1 ? 1.2 : row === 3 ? 0.55 : 0.8
        data.push({ row: slot, col: day, value: Math.round((120 + ((col * 37 + row * 53) % 90)) * weekend * peak) })
      })
    })
    return data
  }, [fx.slots, fx.weekdays])

  return (
    <div className="showcase-stack">
      <Alert>
        <AlertDescription>{t('effects.motionNote')}</AlertDescription>
      </Alert>

      <DemoBlock title={`three.js · ${t('effects.particle')}`} layout="full" wide code="<ParticleField label />">
        <p className="demo__hint">{t('effects.particleDesc')}</p>
        <ParticleField label={t('effects.particleLabel')} className="demo__effect demo__effect--hero" />
      </DemoBlock>

      <DemoGrid>
        <DemoBlock title={`three.js · ${t('effects.globe')}`} layout="full" code="<DataGlobe cities routes label />">
          <p className="demo__hint">{t('effects.globeDesc')}</p>
          <DataGlobe label={t('effects.globeLabel')} cities={CITIES} routes={ROUTES} className="demo__effect" />
        </DemoBlock>

        <DemoBlock title={`three.js · ${t('effects.bar3d')}`} layout="full" code="<BarChart3D data format label />">
          <p className="demo__hint">{t('effects.bar3dDesc')}</p>
          <BarChart3D
            label={t('effects.barLabel')}
            data={bars}
            format={(value) => formatNumber(value, locale)}
            className="demo__effect"
          />
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title={`three.js · ${t('effects.model')}`} layout="full" wide code={'<ModelViewer shape="knot" finish="glossy" />'}>
        <p className="demo__hint">{t('effects.modelDesc')}</p>
        <div className="demo__controls">
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[shape]}
            onValueChange={(next) => next[0] && setShape(next[0] as ModelShape)}
            aria-label={t('effects.shape')}
          >
            {SHAPES.map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {t(`effects.shapes.${value}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[finish]}
            onValueChange={(next) => next[0] && setFinish(next[0] as ModelFinish)}
            aria-label={t('effects.finish')}
          >
            {FINISHES.map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {t(`effects.finishes.${value}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <ModelViewer label={t('effects.modelLabel')} shape={shape} finish={finish} className="demo__effect demo__effect--hero" />
      </DemoBlock>

      <DemoGrid>
        <DemoBlock title={`Canvas 2D · ${t('effects.constellation')}`} layout="full" code="<ConstellationCanvas label />">
          <p className="demo__hint">{t('effects.constellationDesc')}</p>
          <ConstellationCanvas label={t('effects.constellationLabel')} className="demo__effect demo__effect--surface" />
        </DemoBlock>

        <DemoBlock title={`Canvas 2D · ${t('effects.waves')}`} layout="full" code="<WaveLines label />">
          <p className="demo__hint">{t('effects.wavesDesc')}</p>
          <WaveLines label={t('effects.wavesLabel')} className="demo__effect demo__effect--surface" />
        </DemoBlock>
      </DemoGrid>

      <DemoGrid>
        <DemoBlock title={t('effects.spotlight')} layout="full" code="<SpotlightCard>...</SpotlightCard>">
          <SpotlightCard>
            <h3 className="demo__card-title">{t('effects.spotlightTitle')}</h3>
            <p className="demo__card-body">{t('effects.spotlightBody')}</p>
          </SpotlightCard>
        </DemoBlock>

        <DemoBlock title={t('effects.tilt')} layout="full" code="<TiltCard>...</TiltCard>">
          <TiltCard>
            <h3 className="demo__card-title">{t('effects.tiltTitle')}</h3>
            <p className="demo__card-body">{t('effects.tiltBody')}</p>
          </TiltCard>
        </DemoBlock>

        <DemoBlock title={t('effects.confetti')} layout="stack" code="burstConfetti(buttonElement)">
          <p className="demo__hint">{t('effects.confettiDesc')}</p>
          <Button
            ref={confettiButton}
            className="motion-press"
            onClick={() =>
              burstConfetti(confettiButton.current, [colors.chart1, colors.chart2, colors.warning, colors.success])
            }
          >
            <PartyPopperIcon data-icon="inline-start" />
            {t('effects.confettiButton')}
          </Button>
        </DemoBlock>

        <DemoBlock title={t('effects.typewriter')} layout="stack" code="<Typewriter phrases={[...]} />">
          <p className="demo__typewriter">
            <Typewriter phrases={fx.typewriterPhrases} />
          </p>
        </DemoBlock>
      </DemoGrid>

      <DemoGrid>
        <DemoBlock title={t('effects.animatedNumber')} layout="stack" code="<AnimatedNumber value format />">
          <p className="demo__hint">{t('effects.animatedNumberDesc')}</p>
          <div className="demo__numbers" key={replayKey}>
            <AnimatedNumber value={1286400} format={(n) => formatNumber(Math.round(n), locale)} className="demo__number" />
            <AnimatedNumber value={98.6} format={(n) => `${n.toFixed(1)}%`} className="demo__number" />
          </div>
          <Button variant="outline" size="sm" onClick={() => setReplayKey((key) => key + 1)}>
            <RotateCcwIcon data-icon="inline-start" />
            {t('effects.replay')}
          </Button>
        </DemoBlock>

        <DemoBlock title={t('effects.stagger')} layout="stack" code={'<div className="motion-stagger">...</div>'}>
          <p className="demo__hint">{t('effects.staggerDesc')}</p>
          <div className="demo__stagger motion-stagger" key={replayKey}>
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className="demo__stagger-cell" />
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => setReplayKey((key) => key + 1)}>
            <RotateCcwIcon data-icon="inline-start" />
            {t('effects.replay')}
          </Button>
        </DemoBlock>

        <DemoBlock title={t('effects.hover')} layout="stack" code={'className="motion-lift" / "motion-press"'}>
          <p className="demo__hint">{t('effects.hoverDesc')}</p>
          <div className="demo__row">
            <div className="demo__tile motion-lift">motion-lift</div>
            <Button variant="outline" className="motion-press">
              motion-press
            </Button>
          </div>
        </DemoBlock>

        <DemoBlock title={t('effects.feedback')} layout="stack" code={'className="motion-shake | motion-ping | motion-shimmer"'}>
          <div className="demo__row">
            <Button
              variant="outline"
              className={shaking ? 'motion-shake' : undefined}
              onClick={() => setShaking(true)}
              onAnimationEnd={() => setShaking(false)}
            >
              {t('effects.shake')}
            </Button>
            <span className="demo__ping">
              <span className="demo__ping-dot motion-ping" aria-hidden="true" />
              {t('effects.ping')}
            </span>
          </div>
          <div className="demo__shimmer motion-shimmer" role="img" aria-label={t('effects.shimmer')} />
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title={t('effects.reveal')} layout="stack" wide code={'<section className="motion-reveal" />'}>
        <p className="demo__hint">{t('effects.revealDesc')}</p>
        <div className="demo__reveal-list">
          {fx.typewriterPhrases.concat(fx.typewriterPhrases).map((text, i) => (
            <div key={i} className="demo__reveal-item motion-reveal">
              {text}
            </div>
          ))}
        </div>
      </DemoBlock>
    </div>
  )
}
