'use client'

import CharacterCount from '@tiptap/extension-character-count'
import Placeholder from '@tiptap/extension-placeholder'
import { EditorContent, useEditor, useEditorState, type Editor, type Extensions, type JSONContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  BoldIcon,
  CodeIcon,
  Heading2Icon,
  Heading3Icon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  MinusIcon,
  QuoteIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  SquareCodeIcon,
  StrikethroughIcon,
  UnderlineIcon,
  Undo2Icon,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { useControlOpen } from '@/hooks/use-control-open'
import { MaxChars } from './max-chars'
import type { FormControlProps } from '@/lib/inputs/control'
import { countChars } from '@/lib/inputs/format'
import { isSafeLinkUrl, normalizeLinkUrl } from '@/lib/editors/link'
import { cn } from '@/lib/utils'

export type RichTextValue = { json: JSONContent; html: string; text: string; chars: number }

/** 编辑与只读共用同一份 schema：只读渲染也经过它，所以保存的内容不可能带出 schema 之外的标签或属性 */
function createExtensions({ editable, placeholder, maxChars }: { editable: boolean; placeholder?: string; maxChars?: number }): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3] },
      link: {
        // 编辑时点击链接是为了定位光标，不能跳转；只读时才允许点击打开
        openOnClick: !editable,
        autolink: true,
        // 默认校验之外再加一层我们自己的白名单（拒绝 javascript: / data: / 协议相对地址）
        isAllowedUri: (url, context) => isSafeLinkUrl(url) && context.defaultValidate(url),
        HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
      },
    }),
    ...(editable ? [Placeholder.configure({ placeholder: placeholder ?? '' }), CharacterCount.configure({ textCounter: countChars }), MaxChars.configure({ limit: maxChars ?? 0 })] : []),
  ]
}

type ToolbarState = ReturnType<typeof readToolbarState>

function readToolbarState(editor: Editor) {
  return {
    bold: editor.isActive('bold'),
    italic: editor.isActive('italic'),
    underline: editor.isActive('underline'),
    strike: editor.isActive('strike'),
    code: editor.isActive('code'),
    h2: editor.isActive('heading', { level: 2 }),
    h3: editor.isActive('heading', { level: 3 }),
    bullet: editor.isActive('bulletList'),
    ordered: editor.isActive('orderedList'),
    quote: editor.isActive('blockquote'),
    codeBlock: editor.isActive('codeBlock'),
    link: editor.isActive('link'),
    canUndo: editor.can().undo(),
    canRedo: editor.can().redo(),
    chars: editor.storage.characterCount?.characters?.() ?? 0,
  }
}

function LinkButton({ editor, active, tabbable, disabled, onFocusItem }: { editor: Editor; active: boolean; tabbable: boolean; disabled: boolean; onFocusItem: () => void }) {
  const { t } = useI18n()
  const [open, setOpen] = useControlOpen(disabled)
  const [url, setUrl] = useState('')
  const [error, setError] = useState(false)

  const apply = () => {
    const href = normalizeLinkUrl(url)
    if (!href) {
      setError(true)
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setUrl((editor.getAttributes('link').href as string | undefined) ?? '')
          setError(false)
        }
      }}
    >
      <PopoverTrigger
        render={<Button type="button" variant={active ? 'secondary' : 'ghost'} size="icon-sm" disabled={disabled} aria-pressed={active} aria-label={t('editors.rte.link')} title={t('editors.rte.link')} tabIndex={tabbable ? 0 : -1} data-toolbar-item="link" onFocus={onFocusItem} />}
      >
        <LinkIcon />
      </PopoverTrigger>
      <PopoverContent align="start" className="rte__link">
        <form
          className="rte__link-form"
          onSubmit={(event) => {
            event.preventDefault()
            apply()
          }}
        >
          <label className="rte__link-label" htmlFor="rte-link-url">
            {t('editors.rte.linkUrl')}
          </label>
          <Input
            id="rte-link-url"
            value={url}
            placeholder="https://"
            inputMode="url"
            aria-invalid={error || undefined}
            aria-describedby={error ? 'rte-link-error' : undefined}
            onChange={(event) => {
              setUrl(event.target.value)
              setError(false)
            }}
          />
          {error ? (
            <p id="rte-link-error" role="alert" className="rte__link-error">
              {t('editors.rte.linkInvalid')}
            </p>
          ) : null}
          <div className="rte__link-actions">
            {active ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  editor.chain().focus().extendMarkRange('link').unsetLink().run()
                  setOpen(false)
                }}
              >
                {t('editors.rte.unlink')}
              </Button>
            ) : null}
            <Button type="submit" size="sm">
              {t('common.confirm')}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}

function Toolbar({ editor, state, disabled }: { editor: Editor; state: ToolbarState; disabled: boolean }) {
  const { t } = useI18n()
  const root = useRef<HTMLDivElement>(null)
  const [tabbableKey, setTabbableKey] = useState('bold')

  const items = () => [...(root.current?.querySelectorAll<HTMLElement>('[data-toolbar-item]:not([disabled])') ?? [])]

  // 工具栏键盘约定：方向键在按钮间移动，Home / End 到首尾；整个工具栏只占一个 Tab 停靠点
  const onKeyDown = (event: React.KeyboardEvent) => {
    const list = items()
    const index = list.indexOf(document.activeElement as HTMLElement)
    if (index === -1) return
    const target =
      event.key === 'ArrowRight' ? list[(index + 1) % list.length] : event.key === 'ArrowLeft' ? list[(index - 1 + list.length) % list.length] : event.key === 'Home' ? list[0] : event.key === 'End' ? list.at(-1) : undefined
    if (!target) return
    event.preventDefault()
    target.focus()
    setTabbableKey(target.dataset.toolbarItem ?? 'bold')
  }

  const run = useCallback((command: () => boolean) => () => void command(), [])
  const chain = () => editor.chain().focus()

  type Item = { key: string; label: string; icon: React.ReactNode; active?: boolean; disabled?: boolean; onClick: () => void }
  const groups: Item[][] = [
    [
      { key: 'bold', label: t('editors.rte.bold'), icon: <BoldIcon />, active: state.bold, onClick: run(() => chain().toggleBold().run()) },
      { key: 'italic', label: t('editors.rte.italic'), icon: <ItalicIcon />, active: state.italic, onClick: run(() => chain().toggleItalic().run()) },
      { key: 'underline', label: t('editors.rte.underline'), icon: <UnderlineIcon />, active: state.underline, onClick: run(() => chain().toggleUnderline().run()) },
      { key: 'strike', label: t('editors.rte.strike'), icon: <StrikethroughIcon />, active: state.strike, onClick: run(() => chain().toggleStrike().run()) },
      { key: 'code', label: t('editors.rte.code'), icon: <CodeIcon />, active: state.code, onClick: run(() => chain().toggleCode().run()) },
    ],
    [
      { key: 'h2', label: t('editors.rte.h2'), icon: <Heading2Icon />, active: state.h2, onClick: run(() => chain().toggleHeading({ level: 2 }).run()) },
      { key: 'h3', label: t('editors.rte.h3'), icon: <Heading3Icon />, active: state.h3, onClick: run(() => chain().toggleHeading({ level: 3 }).run()) },
    ],
    [
      { key: 'bullet', label: t('editors.rte.bullet'), icon: <ListIcon />, active: state.bullet, onClick: run(() => chain().toggleBulletList().run()) },
      { key: 'ordered', label: t('editors.rte.ordered'), icon: <ListOrderedIcon />, active: state.ordered, onClick: run(() => chain().toggleOrderedList().run()) },
      { key: 'quote', label: t('editors.rte.quote'), icon: <QuoteIcon />, active: state.quote, onClick: run(() => chain().toggleBlockquote().run()) },
      { key: 'codeBlock', label: t('editors.rte.codeBlock'), icon: <SquareCodeIcon />, active: state.codeBlock, onClick: run(() => chain().toggleCodeBlock().run()) },
      { key: 'hr', label: t('editors.rte.hr'), icon: <MinusIcon />, onClick: run(() => chain().setHorizontalRule().run()) },
    ],
  ]
  const history: Item[] = [
    { key: 'undo', label: t('editors.rte.undo'), icon: <Undo2Icon />, disabled: !state.canUndo, onClick: run(() => chain().undo().run()) },
    { key: 'redo', label: t('editors.rte.redo'), icon: <Redo2Icon />, disabled: !state.canRedo, onClick: run(() => chain().redo().run()) },
    { key: 'clear', label: t('editors.rte.clear'), icon: <RemoveFormattingIcon />, onClick: run(() => chain().clearNodes().unsetAllMarks().run()) },
  ]

  // 当前停靠项被禁用（例如撤销按钮）时，退回到第一个按钮，保证工具栏始终有一个 Tab 停靠点
  const disabledKeys = new Set(history.filter((item) => item.disabled).map((item) => item.key))
  const activeKey = disabledKeys.has(tabbableKey) ? 'bold' : tabbableKey

  const renderItem = (item: Item) => {
    return (
      <Button
        key={item.key}
        type="button"
        variant={item.active ? 'secondary' : 'ghost'}
        size="icon-sm"
        aria-label={item.label}
        title={item.label}
        aria-pressed={item.active === undefined ? undefined : item.active}
        disabled={disabled || item.disabled}
        tabIndex={item.key === activeKey ? 0 : -1}
        data-toolbar-item={item.key}
        onFocus={() => setTabbableKey(item.key)}
        // 用 mousedown 阻止默认行为：点按钮时编辑器不失去选区
        onMouseDown={(event) => event.preventDefault()}
        onClick={item.onClick}
      >
        {item.icon}
      </Button>
    )
  }

  return (
    <div ref={root} role="toolbar" aria-label={t('editors.rte.toolbar')} aria-controls="rte-content" className="rte__toolbar" onKeyDown={onKeyDown}>
      {groups.map((group, index) => (
        <div key={index} className="rte__group">
          {group.map(renderItem)}
          <Separator orientation="vertical" className="rte__divider" />
        </div>
      ))}
      <div className="rte__group" onMouseDown={(event) => event.preventDefault()}>
        <LinkButton editor={editor} active={state.link} tabbable={activeKey === 'link'} disabled={disabled} onFocusItem={() => setTabbableKey('link')} />
        <Separator orientation="vertical" className="rte__divider" />
      </div>
      <div className="rte__group">{history.map(renderItem)}</div>
    </div>
  )
}

/**
 * 富文本编辑器（Tiptap / ProseMirror）。
 *  - 内容以 JSON 为准保存（onChange 同时给出 html / 纯文本 / 字数，方便预览与搜索）
 *  - 字数按「看到的字符」统计并限制上限，粘贴超长内容会被截断
 *  - 链接只放行 http / https / mailto / tel 与站内路径，拒绝 javascript: 等
 *  - 显示保存内容时用 RichTextView，不要把 html 直接塞进 dangerouslySetInnerHTML
 */
export function RichTextEditor({
  initialContent,
  onChange,
  label,
  placeholder,
  maxChars = 2000,
  minHeight = 200,
  disabled = false,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  initialContent?: JSONContent | string
  onChange?: (value: RichTextValue) => void
  label: string
  placeholder?: string
  maxChars?: number
  minHeight?: number
} & FormControlProps) {
  const editor = useEditor({
    // Next 在服务端渲染客户端组件：必须关闭首帧同步渲染，否则 hydration 不一致
    immediatelyRender: false,
    extensions: createExtensions({ editable: true, placeholder, maxChars }),
    content: initialContent,
    editable: !disabled,
    editorProps: {
      attributes: {
        id: 'rte-content',
        class: 'rte__content',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        ...(invalid ? { 'aria-invalid': 'true' } : {}),
        ...(describedBy ? { 'aria-describedby': describedBy } : {}),
        // 不可编辑后元素默认无法聚焦，补上 tabindex，键盘用户才能滚动阅读
        ...(disabled ? { 'aria-disabled': 'true', tabindex: '0' } : {}),
      },
    },
    onUpdate: ({ editor: instance }) =>
      onChange?.({
        json: instance.getJSON(),
        html: instance.getHTML(),
        text: instance.getText(),
        chars: instance.storage.characterCount?.characters?.() ?? 0,
      }),
  })

  // useEditor 只在创建时读取 editable，之后的变化要手动同步；第二个参数关掉更新事件，否则会误报「内容已修改」
  useEffect(() => {
    if (editor && editor.isEditable === disabled) editor.setEditable(!disabled, false)
  }, [editor, disabled])

  if (!editor) {
    return <div className="rte rte--loading" style={{ minHeight: minHeight + 48 }} aria-busy="true" />
  }
  return <Surface editor={editor} disabled={disabled} maxChars={maxChars} minHeight={minHeight} />
}

/**
 * 编辑器创建完成后才订阅状态：useEditorState 在 editor 为 null 时拿到的是空快照，
 * 编辑器创建后不会因此重新渲染，会一直停在加载态。
 */
function Surface({ editor, disabled, maxChars, minHeight }: { editor: Editor; disabled: boolean; maxChars: number; minHeight: number }) {
  const { t } = useI18n()
  const state = useEditorState({ editor, selector: ({ editor: instance }) => readToolbarState(instance) })
  const near = state.chars >= maxChars * 0.9

  return (
    <div className="rte">
      <Toolbar editor={editor} state={state} disabled={disabled} />
      <div className="rte__scroll" style={{ minHeight }}>
        <EditorContent editor={editor} />
      </div>
      <div className="rte__footer">
        <span className={cn('rte__count tabular', near && 'rte__count--near')} data-limit={state.chars >= maxChars || undefined}>
          {state.chars} / {maxChars}
        </span>
        <span className="sr-only" aria-live="polite">
          {near ? t('editors.rte.remaining', { count: Math.max(0, maxChars - state.chars) }) : ''}
        </span>
      </div>
    </div>
  )
}

/** 只读渲染：同样经过编辑器的 schema，不信任任意 HTML；链接可点击打开 */
export function RichTextView({ content, className }: { content: JSONContent | string; className?: string }) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: false,
    extensions: createExtensions({ editable: false }),
    content,
    editorProps: { attributes: { class: 'rte__content rte__content--readonly' } },
  })
  if (!editor) return null
  return (
    <div className={cn('rte-view', className)}>
      <EditorContent editor={editor} />
    </div>
  )
}
