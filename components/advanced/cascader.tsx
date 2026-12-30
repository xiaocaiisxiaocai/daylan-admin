'use client'

import { CheckIcon, ChevronDownIcon, ChevronRightIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useControlOpen } from '@/hooks/use-control-open'
import type { FormControlProps } from '@/lib/inputs/control'

export type CascaderOption = { value: string; label: string; children?: CascaderOption[] }

function findPath(options: CascaderOption[], value: string[]) {
  const labels: string[] = []
  let level = options
  for (const part of value) {
    const hit = level.find((option) => option.value === part)
    if (!hit) break
    labels.push(hit.label)
    level = hit.children ?? []
  }
  return labels
}

/**
 * 级联选择：省 / 市 / 区这类层级数据逐列展开。
 * 选中叶子节点即完成；每一列都是 listbox。
 * 键盘：↑↓ / Home / End 在列内移动，→ 展开并进入下一列，← 回到上一列，Enter / 空格选中；每列只占一个 Tab 停靠点。
 */
export function Cascader({
  options,
  value,
  onChange,
  placeholder,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  options: CascaderOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  id?: string
} & FormControlProps) {
  const { t } = useI18n()
  const [open, setOpen] = useControlOpen(Boolean(disabled))
  const [draft, setDraft] = useState<string[]>(value)
  /** 每一列最后聚焦的选项，决定该列的 Tab 停靠点 */
  const [cursor, setCursor] = useState<string[]>([])
  const columnRefs = useRef<(HTMLUListElement | null)[]>([])
  /** 按 → 展开后，要等下一列渲染出来才能聚焦 */
  const pendingColumn = useRef<number | null>(null)
  const labels = findPath(options, value)

  const focusColumn = (depth: number) => columnRefs.current[depth]?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()

  useEffect(() => {
    if (pendingColumn.current === null) return
    focusColumn(pendingColumn.current)
    pendingColumn.current = null
  }, [draft])

  const columns: CascaderOption[][] = [options]
  let level = options
  for (const part of draft) {
    const hit = level.find((option) => option.value === part)
    if (!hit?.children?.length) break
    columns.push(hit.children)
    level = hit.children
  }

  const choose = (depth: number, option: CascaderOption) => {
    const next = [...draft.slice(0, depth), option.value]
    setDraft(next)
    // 上级变了，下级列的内容随之更换，旧的停靠点作废
    setCursor((current) => [...current.slice(0, depth), option.value])
    if (!option.children?.length) {
      onChange(next)
      setOpen(false)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, depth: number, option: CascaderOption) => {
    const items = [...(columnRefs.current[depth]?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
    const index = items.indexOf(event.currentTarget)
    const keys: Record<string, () => void> = {
      ArrowDown: () => items[index + 1]?.focus(),
      ArrowUp: () => items[index - 1]?.focus(),
      Home: () => items[0]?.focus(),
      End: () => items.at(-1)?.focus(),
      ArrowRight: () => {
        if (!option.children?.length) return
        pendingColumn.current = depth + 1
        choose(depth, option)
      },
      ArrowLeft: () => focusColumn(depth - 1),
    }
    const handler = keys[event.key]
    if (handler) {
      event.preventDefault()
      handler()
    }
  }

  return (
    <div className="cascader">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (next) {
            setDraft(value)
            setCursor([])
          }
        }}
      >
        <PopoverTrigger render={<Button id={id} variant="outline" disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="cascader__trigger" />}>
          <span className="cascader__value" data-placeholder={!labels.length || undefined}>
            {labels.length ? labels.join(' / ') : (placeholder ?? t('adv.cascader.placeholder'))}
          </span>
          <ChevronDownIcon data-icon="inline-end" />
        </PopoverTrigger>
        <PopoverContent align="start" className="cascader__panel">
          {columns.map((column, depth) => {
            const stop = [cursor[depth], draft[depth]].find((id) => column.some((option) => option.value === id)) ?? column[0]?.value
            return (
              <ul
                key={depth}
                ref={(element) => {
                  columnRefs.current[depth] = element
                }}
                role="listbox"
                aria-label={`${placeholder ?? t('adv.cascader.placeholder')} ${depth + 1}`}
                className="cascader__column"
              >
                {column.map((option) => {
                  const active = draft[depth] === option.value
                  return (
                    <li key={option.value} role="presentation">
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        tabIndex={stop === option.value ? 0 : -1}
                        className="cascader__option"
                        onClick={() => choose(depth, option)}
                        onFocus={() => setCursor((current) => Object.assign([...current], { [depth]: option.value }))}
                        onKeyDown={(event) => onKeyDown(event, depth, option)}
                      >
                        <span className="cascader__option-label">{option.label}</span>
                        {option.children?.length ? (
                          <ChevronRightIcon aria-hidden="true" />
                        ) : active ? (
                          <CheckIcon aria-hidden="true" />
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )
          })}
        </PopoverContent>
      </Popover>
      {value.length ? (
        <Button variant="ghost" size="icon-sm" disabled={disabled} aria-label={t('adv.cascader.clear')} onClick={() => onChange([])}>
          <XIcon />
        </Button>
      ) : null}
    </div>
  )
}
