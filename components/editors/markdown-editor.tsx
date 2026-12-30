'use client'

import { BoldIcon, CodeIcon, HeadingIcon, ItalicIcon, LinkIcon, ListChecksIcon, ListIcon, ListOrderedIcon, QuoteIcon } from 'lucide-react'
import { useDeferredValue, useRef, useState } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { Segmented } from '@/components/form-controls/segmented'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { isSafeLinkUrl } from '@/lib/editors/link'
import { continueList, togglePrefix, toggleWrap, type LinePrefix, type TextEdit } from '@/lib/editors/markdown'
import type { FormControlProps } from '@/lib/inputs/control'
import { cn } from '@/lib/utils'

type View = 'edit' | 'split' | 'preview'

const TOOLS = [
  { key: 'heading', icon: HeadingIcon },
  { key: 'bold', icon: BoldIcon },
  { key: 'italic', icon: ItalicIcon },
  { key: 'code', icon: CodeIcon },
  { key: 'link', icon: LinkIcon },
  { key: 'bullet', icon: ListIcon },
  { key: 'ordered', icon: ListOrderedIcon },
  { key: 'task', icon: ListChecksIcon },
  { key: 'quote', icon: QuoteIcon },
] as const
type Tool = (typeof TOOLS)[number]['key']

const SHORTCUTS: Record<string, Tool | undefined> = { b: 'bold', i: 'italic', k: 'link' }

/** 页面已有唯一的 h1（PageHeader），正文标题整体降一级，保持文档大纲正确 */
const COMPONENTS: Components = {
  h1: ({ node: _node, ...props }) => <h2 {...props} />,
  h2: ({ node: _node, ...props }) => <h3 {...props} />,
  h3: ({ node: _node, ...props }) => <h4 {...props} />,
  h4: ({ node: _node, ...props }) => <h5 {...props} />,
  a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer nofollow" />,
  // 表格可能比容器宽：横向滚动限制在自身范围内
  table: ({ node: _node, ...props }) => (
    <div className="md-view__table">
      <table {...props} />
    </div>
  ),
}

/**
 * Markdown 只读渲染（GFM：表格、任务列表、删除线）。
 * react-markdown 直接生成 React 元素，不经过 innerHTML；正文里的 HTML 标签按普通文字显示。
 * 链接与图片地址再经过站内统一的白名单，拒绝 javascript: / data:。
 */
export function MarkdownView({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('rte__content md-view', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS} urlTransform={(url) => (isSafeLinkUrl(url) ? url : '')}>
        {content}
      </ReactMarkdown>
    </div>
  )
}

/**
 * Markdown 编辑器：工具栏 + 编辑 / 分栏 / 预览。
 * 整体禁用时仍可切换到预览阅读。
 * 快捷键 Ctrl / ⌘ + B、I、K；列表行内回车自动续行。Tab 不拦截，键盘用户始终能离开编辑区。
 */
export function MarkdownEditor({
  value,
  onChange,
  label,
  placeholder,
  minHeight = 260,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  minHeight?: number
} & FormControlProps) {
  const { t } = useI18n()
  const field = useRef<HTMLTextAreaElement>(null)
  const [view, setView] = useState<View>('split')
  // 长文档的解析让位于输入，打字不会卡顿
  const preview = useDeferredValue(value)

  /** 通过浏览器的插入命令修改文本，保留原生撤销栈；直接改 value 会让 Ctrl+Z 失效 */
  const run = (edit: TextEdit | null) => {
    const element = field.current
    if (!element || !edit) return
    element.focus()
    element.setSelectionRange(edit.from, edit.to)
    const done = document.execCommand(edit.insert ? 'insertText' : 'delete', false, edit.insert)
    if (!done) {
      element.setRangeText(edit.insert, edit.from, edit.to, 'end')
      onChange(element.value)
    }
    element.setSelectionRange(edit.selectionStart, edit.selectionEnd)
  }
  const selection = () => [field.current?.selectionStart ?? 0, field.current?.selectionEnd ?? 0] as const
  const current = () => field.current?.value ?? value
  const wrap = (marker: string, text: string) => run(toggleWrap(current(), ...selection(), marker, text))
  const prefix = (kind: LinePrefix) => run(togglePrefix(current(), ...selection(), kind))
  const link = () => {
    const [start, end] = selection()
    const text = current().slice(start, end) || t('kit.markdown.linkText')
    // 选中地址占位部分，直接粘贴即可替换
    run({ from: start, to: end, insert: `[${text}](https://)`, selectionStart: start + text.length + 3, selectionEnd: start + text.length + 11 })
  }

  const apply = (tool: Tool) => {
    if (tool === 'heading') prefix('h2')
    else if (tool === 'bold') wrap('**', t('kit.markdown.text'))
    else if (tool === 'italic') wrap('*', t('kit.markdown.text'))
    else if (tool === 'code') wrap('`', t('kit.markdown.codeText'))
    else if (tool === 'link') link()
    else prefix(tool)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey) {
      const key = event.key.toLowerCase()
      const tool = SHORTCUTS[key]
      if (!tool) return
      event.preventDefault()
      // Ctrl+K 同时是全局命令面板的快捷键，编辑器内以插入链接为准
      event.nativeEvent.stopImmediatePropagation()
      event.stopPropagation()
      apply(tool)
    } else if (event.key === 'Enter' && !event.shiftKey) {
      const [start, end] = selection()
      const edit = start === end ? continueList(current(), start) : null
      if (!edit) return
      event.preventDefault()
      run(edit)
    }
  }

  return (
    <div className="rte md-editor">
      <div className="rte__toolbar md-editor__toolbar">
        <div className="rte__group" role="group" aria-label={t('editors.rte.toolbar')}>
          {TOOLS.map(({ key, icon: Icon }) => (
            <Button
              key={key}
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t(`kit.markdown.tools.${key}`)}
              title={t(`kit.markdown.tools.${key}`)}
              disabled={disabled || view === 'preview'}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => apply(key)}
            >
              <Icon />
            </Button>
          ))}
        </div>
        <Segmented
          aria-label={t('kit.markdown.view')}
          value={view}
          onChange={setView}
          options={(['edit', 'split', 'preview'] as const).map((item) => ({ value: item, label: t(`kit.markdown.views.${item}`) }))}
        />
      </div>
      <div className="md-editor__panes" data-view={view} style={{ minHeight }}>
        {view === 'preview' ? null : (
          <textarea
            ref={field}
            className="md-editor__input"
            aria-label={label}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            placeholder={placeholder}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
          />
        )}
        {view === 'edit' ? null : (
          <section className="md-editor__preview" aria-label={t('kit.markdown.views.preview')}>
            {preview.trim() ? <MarkdownView content={preview} /> : <p className="md-editor__empty">{t('kit.markdown.empty')}</p>}
          </section>
        )}
      </div>
    </div>
  )
}
