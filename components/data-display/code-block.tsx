'use client'

import { ChevronRightIcon } from 'lucide-react'

import { CopyButton } from '@/components/common/copy-button'
import { cn } from '@/lib/utils'

/**
 * 代码块：等宽字体、可选行号、右上角一键复制。
 * 长行横向滚动而不是折行（折行会破坏缩进与行号对应）；整块可聚焦，键盘用户也能滚动查看。
 */
export function CodeBlock({
  code,
  language,
  title,
  lineNumbers = true,
}: {
  code: string
  language?: string
  title?: string
  lineNumbers?: boolean
}) {
  const lines = code.replace(/\n$/, '').split('\n')
  return (
    <figure className="code-block">
      <figcaption className="code-block__header">
        <span className="code-block__title">{title ?? language ?? ''}</span>
        <CopyButton value={code} variant="ghost" />
      </figcaption>
      <pre className="code-block__pre" tabIndex={0} aria-label={title ?? language}>
        <code className={cn(language && `language-${language}`)}>
          {lines.map((line, index) => (
            <span key={index} className="code-block__line" data-numbered={lineNumbers || undefined}>
              {lineNumbers ? (
                <span className="code-block__no tabular" aria-hidden="true">
                  {index + 1}
                </span>
              ) : null}
              <span className="code-block__text">{line || ' '}</span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  )
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json }

function Primitive({ value }: { value: null | boolean | number | string }) {
  if (value === null) return <span className="json__null">null</span>
  if (typeof value === 'string') return <span className="json__string">&quot;{value}&quot;</span>
  if (typeof value === 'number') return <span className="json__number">{value}</span>
  return <span className="json__boolean">{String(value)}</span>
}

function Node({ name, value, depth, defaultOpen }: { name?: string; value: Json; depth: number; defaultOpen: number }) {
  const key = name === undefined ? null : <span className="json__key">{name}</span>

  if (value === null || typeof value !== 'object') {
    return (
      <div className="json__row">
        {key}
        {key ? <span className="json__sep">: </span> : null}
        <Primitive value={value} />
      </div>
    )
  }

  const entries = Array.isArray(value) ? value.map((item, index) => [String(index), item] as const) : Object.entries(value)
  const [open, close] = Array.isArray(value) ? ['[', ']'] : ['{', '}']
  const summary = `${entries.length} ${Array.isArray(value) ? 'items' : 'keys'}`

  return (
    <details className="json__node" open={depth < defaultOpen}>
      <summary className="json__summary">
        <ChevronRightIcon className="json__chevron" aria-hidden="true" />
        {key}
        {key ? <span className="json__sep">: </span> : null}
        <span className="json__brace">{open}</span>
        <span className="json__hint">
          {' '}
          {summary}{' '}
        </span>
        <span className="json__brace json__close-inline">{close}</span>
      </summary>
      <div className="json__children">
        {entries.map(([childKey, childValue]) => (
          <Node key={childKey} name={childKey} value={childValue} depth={depth + 1} defaultOpen={defaultOpen} />
        ))}
        <div className="json__brace">{close}</div>
      </div>
    </details>
  )
}

/** JSON 查看器：可逐层展开收起的树。用原生 details / summary，键盘与读屏器开箱即用 */
export function JsonViewer({ value, defaultOpen = 2 }: { value: Json; defaultOpen?: number }) {
  return (
    <div className="json" role="group" aria-label="JSON">
      <Node value={value} depth={0} defaultOpen={defaultOpen} />
    </div>
  )
}
