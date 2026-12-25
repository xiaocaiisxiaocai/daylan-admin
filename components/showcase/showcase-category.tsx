'use client'

import { PageHeader } from '@/components/common/page-header'
import { useI18n } from '@/components/providers/preferences-provider'
import { Badge } from '@/components/ui/badge'
import { showcaseRegistry, type ShowcaseCategory } from '@/lib/showcase/registry'

import { AdvancedDemos } from './advanced-demos'
import { BasicDemos } from './basic-demos'
import { EditorsDemos } from './editors-demos'
import { EffectsDemos } from './effects-demos'
import { BusinessDemos } from './business-demos'
import { ChartsDemos } from './charts-demos'
import { DataDemos } from './data-demos'
import { DatetimeDemos } from './datetime-demos'
import { FeedbackDemos } from './feedback-demos'
import { FormDemos } from './form-demos'
import { MediaDemos } from './media-demos'
import { NavigationDemos } from './navigation-demos'
import { OverlayDemos } from './overlay-demos'

const DEMOS: Record<ShowcaseCategory, React.ComponentType> = {
  basic: BasicDemos,
  form: FormDemos,
  data: DataDemos,
  feedback: FeedbackDemos,
  overlay: OverlayDemos,
  navigation: NavigationDemos,
  business: BusinessDemos,
  datetime: DatetimeDemos,
  charts: ChartsDemos,
  editors: EditorsDemos,
  media: MediaDemos,
  advanced: AdvancedDemos,
  effects: EffectsDemos,
}

export function ShowcaseCategoryView({ category }: { category: ShowcaseCategory }) {
  const { t } = useI18n()
  const Demos = DEMOS[category]
  const count = showcaseRegistry[category].components.length

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('showcase.eyebrow')}
        title={t(`showcase.categories.${category}.title`)}
        description={t(`showcase.categories.${category}.desc`)}
        actions={<Badge variant="secondary">{t('showcase.count', { count })}</Badge>}
      />
      <Demos />
    </div>
  )
}
