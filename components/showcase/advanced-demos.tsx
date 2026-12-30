'use client'

import { useRef, useState } from 'react'

import { Kanban, Anchor, type KanbanCard } from '@/components/advanced/board'
import { Cascader, type CascaderOption } from '@/components/advanced/cascader'
import { ColorPicker } from '@/components/advanced/color-picker'
import { ImagePreview } from '@/components/advanced/image-preview'
import { NotificationCenter } from '@/components/advanced/notification-center'
import { NumberInput } from '@/components/advanced/number-input'
import { Rating } from '@/components/advanced/rating'
import { Result } from '@/components/advanced/result'
import { SortableList, type SortableItem } from '@/components/advanced/sortable-list'
import { Transfer, type TransferItem } from '@/components/advanced/transfer'
import { TreeView, type TreeNode } from '@/components/advanced/tree-view'
import { Marquee, Watermark } from '@/components/advanced/widgets'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

import { DemoBlock, DemoGrid } from './demo-block'
import { DashboardGridDemo } from './kit-demos'
import { OrdersTableDemo } from './orders-table-demo'

const REGIONS: CascaderOption[] = [
  {
    value: 'zj',
    label: '浙江 Zhejiang',
    children: [
      { value: 'hz', label: '杭州 Hangzhou', children: [{ value: 'xh', label: '西湖 Xihu' }, { value: 'bj', label: '滨江 Binjiang' }] },
      { value: 'nb', label: '宁波 Ningbo', children: [{ value: 'yz', label: '鄞州 Yinzhou' }] },
    ],
  },
  {
    value: 'gd',
    label: '广东 Guangdong',
    children: [
      { value: 'sz', label: '深圳 Shenzhen', children: [{ value: 'ns', label: '南山 Nanshan' }, { value: 'ft', label: '福田 Futian' }] },
      { value: 'gz', label: '广州 Guangzhou', children: [{ value: 'th', label: '天河 Tianhe' }] },
    ],
  },
  { value: 'sh', label: '上海 Shanghai', children: [{ value: 'pd', label: '浦东 Pudong' }, { value: 'xhq', label: '徐汇 Xuhui' }] },
]

const TREE: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'components',
        label: 'components',
        children: [
          { id: 'ui', label: 'ui', children: [{ id: 'button', label: 'button.tsx' }, { id: 'dialog', label: 'dialog.tsx' }] },
          { id: 'data-table', label: 'data-table.tsx' },
        ],
      },
      { id: 'styles', label: 'styles', children: [{ id: 'tokens', label: 'tokens.css' }, { id: 'motion', label: 'motion.css' }] },
      { id: 'page', label: 'page.tsx' },
    ],
  },
  { id: 'readme', label: 'README.md' },
]

const MEMBERS: TransferItem[] = [
  { value: 'lin', label: '林知远', description: 'zhiyuan.lin@daylan.cn' },
  { value: 'zhou', label: '周雨桐', description: 'yutong.zhou@daylan.cn' },
  { value: 'chen', label: '陈墨', description: 'mo.chen@daylan.cn' },
  { value: 'xu', label: '许嘉禾', description: 'jiahe.xu@daylan.cn', disabled: true },
  { value: 'shen', label: '沈清和', description: 'qinghe.shen@daylan.cn' },
  { value: 'gu', label: '顾言', description: 'yan.gu@daylan.cn' },
  { value: 'han', label: '韩悦', description: 'yue.han@daylan.cn' },
]

const IMAGES = ['/images/gallery-meeting.webp', '/images/gallery-warehouse.webp', '/images/showcase-workspace.webp']

export function AdvancedDemos() {
  const { t, messages } = useI18n()
  const adv = messages.adv

  const [checked, setChecked] = useState<string[]>(['tokens'])
  const [members, setMembers] = useState<string[]>(['chen'])
  const [region, setRegion] = useState<string[]>(['zj', 'hz', 'xh'])
  const [rating, setRating] = useState(4)
  const [color, setColor] = useState('#1f5c99')
  const [quantity, setQuantity] = useState(3)
  const [price, setPrice] = useState(99.5)
  const [showNotice, setShowNotice] = useState(true)
  const [steps, setSteps] = useState<SortableItem[]>(() => adv.sortable.items.map((label, i) => ({ id: `s${i}`, label })))
  const [cards, setCards] = useState<KanbanCard[]>(() =>
    adv.kanban.cards.map((title, i) => ({ id: `k${i}`, title, column: (['todo', 'todo', 'doing', 'doing', 'done', 'done'] as const)[i] ?? 'todo' })),
  )
  const anchorScroll = useRef<HTMLDivElement>(null)
  const anchorSections = adv.anchor.sections.map((title, i) => ({ id: `anchor-section-${i}`, title }))

  return (
    <div className="showcase-stack">
      <DemoBlock title="DataTable+" layout="full" wide code="<DataTable tableId columns data />">
        <OrdersTableDemo />
      </DemoBlock>

      <DemoGrid>
        <DemoBlock title="TreeView" layout="full" code="<TreeView nodes checkable defaultExpanded />">
          <TreeView nodes={TREE} label={t('adv.tree.label')} checkable defaultExpanded={['src', 'components']} checked={checked} onCheckedChange={setChecked} />
          <p className="demo__hint tabular">{t('adv.tree.checked', { count: checked.length })}</p>
        </DemoBlock>

        <DemoBlock title="Cascader" layout="stack" code="<Cascader options value onChange />">
          <Label htmlFor="demo-cascader">{t('adv.cascader.placeholder')}</Label>
          <Cascader id="demo-cascader" options={REGIONS} value={region} onChange={setRegion} />
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="Transfer" layout="full" wide code="<Transfer items value onChange />">
        <Transfer items={MEMBERS} value={members} onChange={setMembers} />
      </DemoBlock>

      <DemoGrid>
        <DemoBlock title="Rating" code="<Rating value onChange />">
          <Rating value={rating} onChange={setRating} />
          <Rating value={3} readOnly />
        </DemoBlock>

        <DemoBlock title="ColorPicker" code="<ColorPicker value onChange />">
          <ColorPicker value={color} onChange={setColor} />
        </DemoBlock>

        <DemoBlock title="NumberInput" layout="stack" code="<NumberInput value min max step precision />">
          <NumberInput value={quantity} onChange={setQuantity} min={1} max={99} aria-label={t('adv.number.quantity')} />
          <NumberInput value={price} onChange={setPrice} min={0} step={0.5} precision={2} prefix="¥" aria-label={t('adv.number.price')} />
        </DemoBlock>

        <DemoBlock title="NotificationCenter" code="<NotificationCenter />">
          <NotificationCenter />
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="Marquee" layout="full" wide code="<Marquee items onClose />">
        {showNotice ? (
          <Marquee items={adv.marquee.items} onClose={() => setShowNotice(false)} />
        ) : (
          <Button variant="outline" size="sm" onClick={() => setShowNotice(true)}>
            {t('common.reset')}
          </Button>
        )}
      </DemoBlock>

      <DemoBlock title="ImagePreview" layout="full" wide code="<ImagePreview images />">
        <ImagePreview images={IMAGES.map((src, i) => ({ src, alt: adv.image.alts[i] ?? '' }))} />
      </DemoBlock>

      <DemoGrid>
        <DemoBlock title="SortableList" layout="full" code="<SortableList items onChange />">
          <SortableList items={steps} onChange={setSteps} />
        </DemoBlock>

        <DemoBlock title="Watermark" layout="full" code="<Watermark text>...</Watermark>">
          <Watermark text={t('adv.watermark.text')} className="demo__watermark">
            <p className="demo__watermark-text">{t('adv.watermark.desc')}</p>
          </Watermark>
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="Kanban" layout="full" wide code="<Kanban columns cards onChange />">
        <Kanban
          columns={(['todo', 'doing', 'done'] as const).map((id) => ({ id, title: t(`adv.kanban.columns.${id}`) }))}
          cards={cards}
          onChange={setCards}
        />
      </DemoBlock>

      <DashboardGridDemo />

      <DemoBlock title="Anchor" layout="full" wide code="<Anchor sections containerRef />">
        <div className="demo__anchor">
          {/* 内容里没有可聚焦元素，容器自身要能聚焦，键盘用户才能滚动 */}
          <div ref={anchorScroll} className="demo__anchor-scroll" tabIndex={0} role="region" aria-label={t('adv.anchor.title')}>
            {anchorSections.map((section) => (
              <section key={section.id} id={section.id} className="demo__anchor-section">
                <h3 className="demo__anchor-heading">{section.title}</h3>
                <p className="demo__anchor-body">{t('adv.anchor.body', { name: section.title })}</p>
              </section>
            ))}
          </div>
          <Anchor sections={anchorSections} containerRef={anchorScroll} title={t('adv.anchor.title')} />
        </div>
      </DemoBlock>

      <DemoBlock title="Result" layout="full" wide code={'<Result status="success" title description actions />'}>
        <div className="demo__results">
          {(['success', 'error', 'warning', 'info', 'forbidden', 'notFound', 'serverError'] as const).map((status) => (
            <Result
              key={status}
              compact
              status={status}
              title={t(`adv.result.${status}.title`)}
              description={t(`adv.result.${status}.desc`)}
              actions={
                <Button size="sm" variant={status === 'success' ? 'default' : 'outline'}>
                  {status === 'error' || status === 'serverError' ? t('adv.result.retry') : t('adv.result.viewDetail')}
                </Button>
              }
            />
          ))}
        </div>
      </DemoBlock>
    </div>
  )
}
