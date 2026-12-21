'use client'

import { CheckIcon, ChevronDownIcon, ChevronRightIcon, XIcon } from 'lucide-react'
import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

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
 * 选中叶子节点即完成；每一列都是 listbox，可用 Tab 在列间切换、方向键在列内移动。
 */
export function Cascader({
  options,
  value,
  onChange,
  placeholder,
  id,
}: {
  options: CascaderOption[]
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  id?: string
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>(value)
  const labels = findPath(options, value)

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
    if (!option.children?.length) {
      onChange(next)
      setOpen(false)
    }
  }

  return (
    <div className="cascader">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (next) setDraft(value)
        }}
      >
        <PopoverTrigger render={<Button id={id} variant="outline" className="cascader__trigger" />}>
          <span className="cascader__value" data-placeholder={!labels.length || undefined}>
            {labels.length ? labels.join(' / ') : (placeholder ?? t('adv.cascader.placeholder'))}
          </span>
          <ChevronDownIcon data-icon="inline-end" />
        </PopoverTrigger>
        <PopoverContent align="start" className="cascader__panel">
          {columns.map((column, depth) => (
            <ul key={depth} role="listbox" aria-label={`${placeholder ?? t('adv.cascader.placeholder')} ${depth + 1}`} className="cascader__column">
              {column.map((option) => {
                const active = draft[depth] === option.value
                return (
                  <li key={option.value} role="presentation">
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      className="cascader__option"
                      onClick={() => choose(depth, option)}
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
          ))}
        </PopoverContent>
      </Popover>
      {value.length ? (
        <Button variant="ghost" size="icon-sm" aria-label={t('adv.cascader.clear')} onClick={() => onChange([])}>
          <XIcon />
        </Button>
      ) : null}
    </div>
  )
}
