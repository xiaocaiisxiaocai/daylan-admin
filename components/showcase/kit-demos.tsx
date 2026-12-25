'use client'

import { useMemo, useState } from 'react'

import { DonutChart } from '@/components/charts/round-charts'
import { BarSeriesChart } from '@/components/charts/series-charts'
import { MarkdownEditor } from '@/components/editors'
import { CronEditor } from '@/components/form-controls/cron-editor'
import { MentionInput, MentionText } from '@/components/form-controls/mention-input'
import { DashboardGrid, GanttChart, type GanttTask } from '@/components/planning'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { fromDayNumber, toDayNumber } from '@/lib/gantt/timeline'
import { emptyMention, type MentionPerson } from '@/lib/inputs/mention'
import type { GridItem } from '@/lib/layout/grid'

import { DemoBlock, DemoGrid } from './demo-block'
import { MountWhenVisible } from './mount-when-visible'

const PEOPLE: MentionPerson[] = [
  { id: 'lin', name: '林知远', description: 'zhiyuan.lin@daylan.cn', keywords: ['linzhiyuan', 'lzy'] },
  { id: 'zhou', name: '周雨桐', description: 'yutong.zhou@daylan.cn', keywords: ['zhouyutong', 'zyt'] },
  { id: 'chen', name: '陈墨', description: 'mo.chen@daylan.cn', keywords: ['chenmo', 'cm'] },
  { id: 'xu', name: '许嘉禾', description: 'jiahe.xu@daylan.cn', keywords: ['xujiahe', 'xjh'] },
  { id: 'han', name: '韩悦', description: 'yue.han@daylan.cn', keywords: ['hanyue', 'hy'] },
]

/** 提及输入与 Cron 编辑器（表单分类） */
export function InputKitDemos() {
  const { t } = useI18n()
  const [comment, setComment] = useState(emptyMention)
  const [cron, setCron] = useState('30 9 * * 1-5')

  return (
    <DemoGrid>
      <DemoBlock title="MentionInput" layout="stack" code="<MentionInput value onChange people label />">
        <MentionInput value={comment} onChange={setComment} people={PEOPLE} label={t('kit.demo.mentionLabel')} placeholder={t('kit.demo.mentionPlaceholder')} />
        {comment.text ? (
          <>
            <MentionText value={comment} />
            <p className="demo__hint">{t('kit.demo.mentionResult')}</p>
            <code className="demo__code-text">{JSON.stringify(comment.mentions.map((mention) => mention.id))}</code>
          </>
        ) : null}
      </DemoBlock>

      <DemoBlock title="CronEditor" layout="stack" code="<CronEditor value={expression} onChange={setExpression} />">
        <p className="demo__hint">{t('kit.demo.cronHint')}</p>
        <CronEditor value={cron} onChange={setCron} />
      </DemoBlock>
    </DemoGrid>
  )
}

export function MarkdownDemo() {
  const { t } = useI18n()
  const [value, setValue] = useState(() => t('kit.demo.markdown'))
  return (
    <DemoBlock title="MarkdownEditor" layout="stack" wide code="<MarkdownEditor value onChange label />">
      <MountWhenVisible className="min-h-64 w-full">
        <MarkdownEditor value={value} onChange={setValue} label={t('kit.demo.markdownLabel')} />
      </MountWhenVisible>
    </DemoBlock>
  )
}

/** [起始偏移, 天数, 完成度, 依赖]，相对今天计算，示例始终能看到今日线 */
const PLAN: [number, number, number, number[]][] = [
  [-10, 4, 100, []],
  [-6, 5, 80, [0]],
  [-1, 9, 35, [1]],
  [-3, 8, 50, [0]],
  [8, 5, 0, [2, 3]],
  [12, 2, 0, [4]],
]

function GanttSample() {
  const { t, messages } = useI18n()
  const names = messages.kit.demo.ganttTasks
  const [tasks, setTasks] = useState<GanttTask[]>(() => {
    const today = toDayNumber(new Intl.DateTimeFormat('en-CA').format(new Date()))
    return PLAN.map(([offset, days, progress, dependencies], index) => ({
      id: `g${index}`,
      name: names[index] ?? '',
      start: fromDayNumber(today + offset),
      end: fromDayNumber(today + offset + days - 1),
      progress,
      dependencies: dependencies.map((item) => `g${item}`),
    }))
  })
  return <GanttChart tasks={tasks} onChange={setTasks} label={t('kit.demo.ganttLabel')} />
}

export function GanttDemo() {
  const { t } = useI18n()
  return (
    <DemoBlock title="GanttChart" layout="stack" wide code="<GanttChart tasks onChange label />">
      <p className="demo__hint">{t('kit.demo.ganttHint')}</p>
      <MountWhenVisible className="min-h-80 w-full">
        <GanttSample />
      </MountWhenVisible>
    </DemoBlock>
  )
}

const LAYOUT: GridItem[] = [
  { id: 'revenue', x: 0, y: 0, w: 7, h: 4, minW: 4, minH: 3 },
  { id: 'orders', x: 7, y: 0, w: 5, h: 4, minW: 3, minH: 3 },
  { id: 'notes', x: 0, y: 4, w: 12, h: 2, minW: 3, minH: 2 },
]

export function DashboardGridDemo() {
  const { t } = useI18n()
  const [layout, setLayout] = useState(LAYOUT)
  const [editing, setEditing] = useState(false)

  const widgets = useMemo(
    () => [
      {
        id: 'revenue',
        title: t('kit.demo.gridWidgets.revenue'),
        content: (
          <BarSeriesChart
            data={[42, 51, 48, 63, 70, 66].map((value, index) => ({ month: `${index + 1}`, value }))}
            xKey="month"
            series={[{ key: 'value', label: t('kit.demo.gridWidgets.revenue') }]}
          />
        ),
      },
      {
        id: 'orders',
        title: t('kit.demo.gridWidgets.orders'),
        content: <DonutChart data={[{ key: 'web', label: 'Web', value: 62 }, { key: 'app', label: 'App', value: 28 }, { key: 'api', label: 'API', value: 10 }]} totalLabel={t('kit.demo.gridWidgets.orders')} />,
      },
      { id: 'notes', title: t('kit.demo.gridWidgets.notes'), content: <p className="demo__hint">{t('kit.demo.gridNote')}</p> },
    ],
    [t],
  )

  return (
    <DemoBlock title="DashboardGrid" layout="stack" wide code="<DashboardGrid widgets layout onLayoutChange editable />">
      <div className="demo__toolbar">
        <Button size="sm" variant={editing ? 'default' : 'outline'} aria-pressed={editing} onClick={() => setEditing(!editing)}>
          {t(editing ? 'kit.demo.gridDone' : 'kit.demo.gridEdit')}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setLayout(LAYOUT)}>
          {t('common.reset')}
        </Button>
      </div>
      <p className="demo__hint">{t('kit.demo.gridHint')}</p>
      <DashboardGrid widgets={widgets} layout={layout} onLayoutChange={setLayout} editable={editing} />
    </DemoBlock>
  )
}
