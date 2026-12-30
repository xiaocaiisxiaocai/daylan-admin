'use client'

import { BellIcon, CircleHelpIcon, LayoutGridIcon, ListIcon, MessageSquareIcon, RefreshCwIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import type { TreeNode } from '@/components/advanced/tree-view'
import { CommentThread, type CommentItem } from '@/components/data-display/comment'
import { CodeBlock, JsonViewer } from '@/components/data-display/code-block'
import { Indicator } from '@/components/data-display/indicator'
import { ProgressRing } from '@/components/data-display/progress-ring'
import { QRCode } from '@/components/data-display/qr-code'
import { CheckableTag, Tag } from '@/components/data-display/tag'
import { VirtualList } from '@/components/data-display/virtual-list'
import { FloatButton, FloatButtonGroup } from '@/components/feedback-extras/float-button'
import { LoadingOverlay } from '@/components/feedback-extras/loading-overlay'
import { Popconfirm } from '@/components/feedback-extras/popconfirm'
import { SplitButton } from '@/components/feedback-extras/split-button'
import { Tour } from '@/components/feedback-extras/tour'
import { CountedTextarea } from '@/components/form-controls/counted-textarea'
import { CurrencyInput } from '@/components/form-controls/currency-input'
import { OptionCards } from '@/components/form-controls/option-cards'
import { PhoneInput } from '@/components/form-controls/phone-input'
import { RangeSlider } from '@/components/form-controls/range-slider'
import { RemoteMultiSelect, RemoteSelect } from '@/components/form-controls/remote-select'
import { Segmented } from '@/components/form-controls/segmented'
import { TreeSelect } from '@/components/form-controls/tree-select'
import { useI18n } from '@/components/providers/preferences-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { formatNumber } from '@/lib/format'
import type { PhoneCountry } from '@/lib/inputs/format'
import type { RemoteOption } from '@/lib/inputs/remote'
import { toastError } from '@/lib/toast'
import { loadUserOptions } from '@/lib/users/options'

import { DemoBlock, DemoGrid } from './demo-block'

type PlanId = 'free' | 'team' | 'enterprise'

export function FormExtraDemos() {
  const { t, locale } = useI18n()
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('week')
  const [price, setPrice] = useState<[number, number]>([200, 600])
  const [plan, setPlan] = useState<PlanId>('team')
  const [department, setDepartment] = useState<string | null>('frontend')
  const [owner, setOwner] = useState<RemoteOption | null>(null)
  const [members, setMembers] = useState<RemoteOption[]>([])
  const [country, setCountry] = useState<PhoneCountry['id']>('CN')
  const [phone, setPhone] = useState('13800138000')
  const [amount, setAmount] = useState<number | null>(1288.5)
  const [note, setNote] = useState('')

  const org = useMemo<TreeNode[]>(
    () => [
      {
        id: 'root',
        label: t('extras.demo.org.root'),
        children: [
          { id: 'rd', label: t('extras.demo.org.rd'), children: [{ id: 'frontend', label: t('extras.demo.org.frontend') }, { id: 'backend', label: t('extras.demo.org.backend') }] },
          { id: 'design', label: t('extras.demo.org.design') },
          { id: 'sales', label: t('extras.demo.org.sales'), children: [{ id: 'east', label: t('extras.demo.org.east') }] },
        ],
      },
    ],
    [t],
  )

  return (
    <div className="showcase-stack">
      <DemoGrid>
        <DemoBlock title="Segmented" layout="stack" code="<Segmented options value onChange aria-label />">
          <Segmented
            aria-label={t('extras.demo.viewMode')}
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: t('extras.demo.list'), icon: <ListIcon /> },
              { value: 'grid', label: t('extras.demo.grid'), icon: <LayoutGridIcon /> },
            ]}
          />
          <Segmented
            aria-label={t('extras.demo.granularity')}
            value={granularity}
            onChange={setGranularity}
            block
            options={[
              { value: 'day', label: t('extras.demo.day') },
              { value: 'week', label: t('extras.demo.week') },
              { value: 'month', label: t('extras.demo.month') },
            ]}
          />
        </DemoBlock>

        <DemoBlock title="RangeSlider" layout="stack" code="<RangeSlider value onChange min max step />">
          <RangeSlider label={t('extras.demo.price')} value={price} onChange={setPrice} min={0} max={1000} step={10} format={(n) => `¥${formatNumber(n, locale)}`} />
        </DemoBlock>

        <DemoBlock title="TreeSelect" layout="stack" code="<TreeSelect nodes value onChange />">
          <Label htmlFor="extra-dept">{t('extras.demo.department')}</Label>
          <TreeSelect
            id="extra-dept"
            nodes={org}
            value={department}
            onChange={setDepartment}
            label={t('extras.demo.department')}
            placeholder={t('extras.demo.pickDepartment')}
            defaultExpanded={['root', 'rd']}
          />
        </DemoBlock>

        <DemoBlock title="RemoteSelect" layout="stack" code='<RemoteSelect source="users" load={loadUserOptions} value onChange />'>
          <Label htmlFor="extra-owner">{t('extras.demo.owner')}</Label>
          <RemoteSelect id="extra-owner" source="users" load={loadUserOptions} value={owner} onChange={setOwner} placeholder={t('extras.demo.searchUser')} />
          <Label htmlFor="extra-members">{t('extras.demo.members')}</Label>
          <RemoteMultiSelect id="extra-members" source="users" load={loadUserOptions} value={members} onChange={setMembers} placeholder={t('extras.demo.searchUser')} />
        </DemoBlock>

        <DemoBlock title="PhoneInput" layout="stack" code="<PhoneInput value onChange countryId />">
          <Label htmlFor="extra-phone">{t('extras.demo.phoneLabel')}</Label>
          <PhoneInput id="extra-phone" value={phone} onChange={setPhone} countryId={country} onCountryChange={setCountry} />
        </DemoBlock>

        <DemoBlock title="CurrencyInput" layout="stack" code="<CurrencyInput value onChange min max />">
          <Label htmlFor="extra-amount">{t('extras.demo.amount')}</Label>
          <CurrencyInput id="extra-amount" value={amount} onChange={setAmount} min={0} max={50000} />
        </DemoBlock>

        <DemoBlock title="CountedTextarea" layout="stack" code="<CountedTextarea value onChange maxChars={60} />">
          <Label htmlFor="extra-note">{t('extras.demo.note')}</Label>
          <CountedTextarea id="extra-note" label={t('extras.demo.note')} value={note} onChange={setNote} maxChars={60} placeholder={t('extras.demo.notePlaceholder')} />
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="OptionCards" layout="full" wide code="<OptionCards options value onChange aria-label />">
        <OptionCards
          aria-label={t('extras.demo.plan')}
          value={plan}
          onChange={setPlan}
          options={(['free', 'team', 'enterprise'] as const).map((id) => ({
            value: id,
            title: t(`extras.demo.plans.${id}.title`),
            meta: t(`extras.demo.plans.${id}.meta`),
            description: t(`extras.demo.plans.${id}.desc`),
          }))}
        />
      </DemoBlock>
    </div>
  )
}

const BASE_TIME = Date.UTC(2026, 2, 1, 8, 0)
const SAMPLE_JSON = {
  id: 'u_1000',
  name: '林知远',
  roles: ['admin', 'editor'],
  profile: { department: 'product', active: true, lastLogin: null, score: 98.5 },
  tags: [],
}
const SAMPLE_CODE = `export function can(role: string | null, permission: Permission) {
  // 失败时一律拒绝：未登录、未知角色都没有任何权限
  if (!role || !Object.hasOwn(ROLE_PERMISSIONS, role)) return false
  return ROLE_PERMISSIONS[role].includes(permission)
}`

export function DataExtraDemos() {
  const { t, messages } = useI18n()
  const demo = messages.extras.demo
  const [tags, setTags] = useState(demo.tagNames)
  const [picked, setPicked] = useState<string[]>([demo.interestNames[0] ?? ''])
  const rows = useMemo(() => Array.from({ length: 10_000 }, (_, i) => i + 1), [])
  const [comments, setComments] = useState<CommentItem[]>(() =>
    demo.comments.map((item, index) => ({
      id: `c${index}`,
      author: item.author,
      content: item.content,
      time: BASE_TIME + index * 3_600_000,
      likes: 3 - index,
      replies: 'replies' in item && item.replies ? item.replies.map((reply, r) => ({ id: `c${index}-${r}`, author: reply.author, content: reply.content, time: BASE_TIME + (index + 1) * 3_600_000, likes: 1 })) : undefined,
    })),
  )

  const addComment = (parentId: string | null, text: string) => {
    const created: CommentItem = { id: `n${Date.now()}`, author: demo.comments[0]?.replies?.[0]?.author ?? 'Me', content: text, time: Date.now(), likes: 0 }
    setComments((list) =>
      parentId === null
        ? [created, ...list]
        : list.map((item) => (item.id === parentId ? { ...item, replies: [...(item.replies ?? []), created] } : item)),
    )
  }

  return (
    <div className="showcase-stack">
      <DemoGrid>
        <DemoBlock title="Tag / CheckableTag" layout="stack" code="<Tag tone onClose>文本</Tag>">
          <span className="demo__hint">{t('extras.demo.tags')}</span>
          <div className="demo__tags">
            {tags.map((name, index) => (
              <Tag key={name} tone={(['primary', 'success', 'warning', 'danger'] as const)[index % 4]} onClose={() => setTags((list) => list.filter((item) => item !== name))}>
                {name}
              </Tag>
            ))}
          </div>
          <span className="demo__hint">{t('extras.demo.interests')}</span>
          <div className="demo__tags">
            {demo.interestNames.map((name) => (
              <CheckableTag key={name} checked={picked.includes(name)} onCheckedChange={(on) => setPicked((list) => (on ? [...list, name] : list.filter((item) => item !== name)))}>
                {name}
              </CheckableTag>
            ))}
          </div>
        </DemoBlock>

        <DemoBlock title="ProgressRing" layout="center" code="<ProgressRing value={72} label tone />">
          <div className="demo__rings">
            <div className="demo__ring">
              <ProgressRing value={72} label={t('extras.demo.storage')} />
              <span className="demo__hint">{t('extras.demo.storage')}</span>
            </div>
            <div className="demo__ring">
              <ProgressRing value={100} tone="success" label={t('extras.demo.tasks')} />
              <span className="demo__hint">{t('extras.demo.tasks')}</span>
            </div>
            <div className="demo__ring">
              <ProgressRing value={91} tone="danger" label={t('extras.demo.quota')} />
              <span className="demo__hint">{t('extras.demo.quota')}</span>
            </div>
          </div>
        </DemoBlock>

        <DemoBlock title="Indicator" code="<Indicator count={3} label>…</Indicator>">
          <Indicator count={3} label={t('extras.demo.bell')}>
            <Button variant="outline" size="icon" aria-label={t('extras.demo.bell')}>
              <BellIcon />
            </Button>
          </Indicator>
          <Indicator count={128} max={99}>
            <Button variant="outline" size="icon" aria-label={t('extras.comment.title')}>
              <MessageSquareIcon />
            </Button>
          </Indicator>
          <Indicator dot tone="success" label={t('extras.demo.online')}>
            <Avatar>
              <AvatarFallback>林</AvatarFallback>
            </Avatar>
          </Indicator>
        </DemoBlock>

        <DemoBlock title="QRCode" layout="center" code="<QRCode value label size />">
          <QRCode value="https://example.com/components/data" label={t('extras.demo.qrLabel')} size={144} />
        </DemoBlock>
      </DemoGrid>

      <DemoGrid>
        <DemoBlock title="CodeBlock" layout="full" code="<CodeBlock code language title />">
          <CodeBlock code={SAMPLE_CODE} language="ts" title={t('extras.demo.codeTitle')} />
        </DemoBlock>

        <DemoBlock title="JsonViewer" layout="full" code="<JsonViewer value defaultOpen={2} />">
          <JsonViewer value={SAMPLE_JSON} />
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="VirtualList" layout="full" wide code="<VirtualList items itemHeight height renderItem />">
        <p className="demo__hint">{t('extras.demo.virtualHint')}</p>
        <VirtualList
          items={rows}
          itemHeight={40}
          height={240}
          label={t('extras.demo.virtualHint')}
          getKey={(row) => String(row)}
          renderItem={(row) => (
            <>
              <span className="tabular text-muted-foreground">{String(row).padStart(5, '0')}</span>
              <span>{t('extras.demo.rowLabel', { n: formatNumber(row, 'en-US') })}</span>
            </>
          )}
        />
      </DemoBlock>

      <DemoBlock title="CommentThread" layout="full" wide code="<CommentThread comments onSubmit />">
        <CommentThread comments={comments} onSubmit={addComment} />
      </DemoBlock>
    </div>
  )
}

export function FeedbackExtraDemos() {
  const { messages } = useI18n()
  const demo = messages.extras.demo
  const [tourOpen, setTourOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [refreshes, setRefreshes] = useState(0)

  const reload = () => {
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setRefreshes((count) => count + 1)
    }, 1500)
  }

  return (
    <div className="showcase-stack">
      <DemoGrid>
        <DemoBlock title="Popconfirm" code="<Popconfirm title onConfirm destructive><Button/></Popconfirm>">
          <Popconfirm title={demo.removeMember} description={demo.removeDesc} confirmText={demo.remove} destructive onConfirm={() => void toast.success(demo.remove)}>
            <Button variant="outline">{demo.remove}</Button>
          </Popconfirm>
          <Popconfirm
            title={demo.revokeTitle}
            description={demo.revokeDesc}
            onConfirm={() => new Promise<void>((resolve) => setTimeout(() => (toast.success(demo.revokeInvite), resolve()), 900))}
          >
            <Button variant="ghost">{demo.revokeInvite}</Button>
          </Popconfirm>
        </DemoBlock>

        <DemoBlock title="SplitButton" code="<SplitButton label onClick items />">
          <SplitButton
            label={demo.save}
            onClick={() => toast.success(demo.save)}
            items={[
              { label: demo.saveAs, onClick: () => toast(demo.saveAs) },
              { label: demo.saveClose, onClick: () => toast(demo.saveClose) },
              { label: demo.discard, onClick: () => toastError(demo.discard), destructive: true },
            ]}
          />
        </DemoBlock>

        <DemoBlock title="Tour" layout="stack" code="<Tour steps open onClose />">
          <div className="demo__tour-targets">
            <Button variant="outline" id="tour-plan">
              {demo.tourTargets.plan}
            </Button>
            <Button variant="outline" id="tour-phone">
              {demo.tourTargets.phone}
            </Button>
            <Button id="tour-submit">{demo.tourTargets.submit}</Button>
          </div>
          <Button variant="secondary" onClick={() => setTourOpen(true)}>
            {demo.tourStart}
          </Button>
          <Tour
            open={tourOpen}
            onClose={() => setTourOpen(false)}
            steps={[
              { target: '#tour-plan', title: demo.tourSteps[0]?.title ?? '', description: demo.tourSteps[0]?.description ?? '' },
              { target: '#tour-phone', title: demo.tourSteps[1]?.title ?? '', description: demo.tourSteps[1]?.description ?? '' },
              { target: '#tour-submit', title: demo.tourSteps[2]?.title ?? '', description: demo.tourSteps[2]?.description ?? '', side: 'top' },
            ]}
          />
        </DemoBlock>

        <DemoBlock title="FloatButton" layout="stack" code="<FloatButtonGroup><FloatButton label icon /></FloatButtonGroup>">
          <p className="demo__hint">{demo.floatHint}</p>
          <div className="demo__float-stage">
            <FloatButtonGroup position="absolute">
              <FloatButton label={demo.float.help} icon={<CircleHelpIcon />} />
              <FloatButton label={demo.float.feedback} icon={<MessageSquareIcon />} primary />
            </FloatButtonGroup>
          </div>
        </DemoBlock>
      </DemoGrid>

      <DemoBlock title="LoadingOverlay" layout="stack" wide code="<LoadingOverlay loading label>…</LoadingOverlay>">
        <LoadingOverlay loading={loading} label={demo.loadingLabel}>
          <div className="demo__loaded">
            <p className="demo__loaded-title tabular">
              {demo.loadedAt} · {refreshes}
            </p>
            <p className="demo__hint">{demo.loadedBody}</p>
            <Button variant="outline" size="sm" onClick={reload}>
              <RefreshCwIcon data-icon="inline-start" />
              {demo.reload}
            </Button>
          </div>
        </LoadingOverlay>
      </DemoBlock>
    </div>
  )
}
