'use client'

import type { JSONContent } from '@tiptap/react'
import { useMemo, useRef, useState } from 'react'

import { RichTextEditor, RichTextView, type RichTextValue } from '@/components/editors'
import { FlowEditor, OrgChart, type FlowDefinition, type OrgPerson } from '@/components/flow'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'

import { DemoBlock } from './demo-block'
import { GanttDemo, MarkdownDemo } from './kit-demos'
import { MountWhenVisible } from './mount-when-visible'

const PARENTS = [undefined, 'p0', 'p0', 'p1', 'p2', 'p2', 'p1', 'p3'] as const

export function EditorsDemos() {
  const { t, messages } = useI18n()
  const demo = messages.editors.demo
  const latest = useRef<RichTextValue | null>(null)
  const [saved, setSaved] = useState<{ json: JSONContent; version: number } | null>(null)

  const initialContent = useMemo<JSONContent>(
    () => ({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: demo.initial.title }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: demo.initial.intro },
            { type: 'text', text: demo.initial.bold, marks: [{ type: 'bold' }] },
            { type: 'text', text: demo.initial.after },
            { type: 'text', text: demo.initial.link, marks: [{ type: 'link', attrs: { href: '/dashboard' } }] },
            { type: 'text', text: '.' },
          ],
        },
        {
          type: 'bulletList',
          content: demo.initial.list.map((text) => ({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })),
        },
      ],
    }),
    [demo],
  )

  const flow = useMemo<FlowDefinition>(
    () => ({
      nodes: [
        { id: 's', kind: 'start', label: demo.flow.start },
        { id: 'm', kind: 'task', label: demo.flow.manager },
        { id: 'd', kind: 'decision', label: demo.flow.amount },
        { id: 'f', kind: 'task', label: demo.flow.finance },
        { id: 'a', kind: 'task', label: demo.flow.auto },
        { id: 'e', kind: 'end', label: demo.flow.done },
      ],
      edges: [
        { source: 's', target: 'm' },
        { source: 'm', target: 'd' },
        { source: 'd', target: 'f' },
        { source: 'd', target: 'a' },
        { source: 'f', target: 'e' },
        { source: 'a', target: 'e' },
      ],
    }),
    [demo],
  )

  const people = useMemo<OrgPerson[]>(
    () => demo.people.map(([name, title], index) => ({ id: `p${index}`, name: name ?? '', title: title ?? '', parentId: PARENTS[index] })),
    [demo],
  )

  return (
    <div className="showcase-stack">
      <DemoBlock title="RichTextEditor" layout="stack" wide code="<RichTextEditor initialContent onChange label maxChars />">
        <MountWhenVisible className="min-h-64 w-full">
          <RichTextEditor
            label={t('editors.demo.rteLabel')}
            placeholder={t('editors.demo.rtePlaceholder')}
            initialContent={initialContent}
            maxChars={600}
            onChange={(value) => (latest.current = value)}
          />
        </MountWhenVisible>
        <p className="demo__hint">{t('editors.demo.safeHint')}</p>
        <div>
          <Button variant="secondary" onClick={() => setSaved((current) => ({ json: latest.current?.json ?? initialContent, version: (current?.version ?? 0) + 1 }))}>
            {t('editors.demo.save')}
          </Button>
        </div>
      </DemoBlock>

      <DemoBlock title="RichTextView" layout="stack" wide code="<RichTextView content={json} />">
        <p className="demo__hint">{t('editors.demo.preview')}</p>
        {saved ? <RichTextView key={saved.version} content={saved.json} /> : <p className="demo__hint">{t('editors.demo.previewEmpty')}</p>}
      </DemoBlock>

      <MarkdownDemo />

      <DemoBlock title="FlowEditor" layout="stack" wide code="<FlowEditor initial={{ nodes, edges }} />">
        <p className="demo__hint">{t('editors.demo.flowHint')}</p>
        <MountWhenVisible className="min-h-[28rem] w-full">
          <FlowEditor initial={flow} />
        </MountWhenVisible>
      </DemoBlock>

      <DemoBlock title="OrgChart" layout="stack" wide code="<OrgChart people={[{ id, name, title, parentId }]} />">
        <p className="demo__hint">{t('editors.demo.orgHint')}</p>
        <MountWhenVisible className="min-h-[26rem] w-full">
          <OrgChart people={people} />
        </MountWhenVisible>
      </DemoBlock>

      <GanttDemo />
    </div>
  )
}
