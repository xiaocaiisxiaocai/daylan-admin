'use client'

import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from 'lucide-react'
import { useId, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import type { FormControlProps } from '@/lib/inputs/control'

export type TransferItem = { value: string; label: string; description?: string; disabled?: boolean }

function TransferPanel({
  title,
  items,
  selected,
  onSelectedChange,
  disabled,
}: {
  title: string
  items: TransferItem[]
  selected: Set<string>
  onSelectedChange: (next: Set<string>) => void
  disabled?: boolean
}) {
  const { t } = useI18n()
  const id = useId()
  const [query, setQuery] = useState('')
  const shown = items.filter((item) => `${item.label} ${item.description ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
  const selectable = shown.filter((item) => !item.disabled)
  const allChecked = selectable.length > 0 && selectable.every((item) => selected.has(item.value))
  const someChecked = selectable.some((item) => selected.has(item.value))

  const toggle = (value: string) => {
    const next = new Set(selected)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    onSelectedChange(next)
  }

  return (
    <section className="transfer__panel" aria-labelledby={`${id}-title`}>
      <header className="transfer__header">
        <Checkbox
          aria-label={`${t('adv.transfer.selectAll')}：${title}`}
          checked={allChecked}
          indeterminate={someChecked && !allChecked}
          disabled={disabled || !selectable.length}
          onCheckedChange={(value) => {
            const next = new Set(selected)
            for (const item of selectable) {
              if (value) next.add(item.value)
              else next.delete(item.value)
            }
            onSelectedChange(next)
          }}
        />
        <h3 id={`${id}-title`} className="transfer__title">
          {title}
        </h3>
        <span className="transfer__count tabular">
          {t('adv.transfer.count', { selected: [...selected].filter((v) => items.some((i) => i.value === v)).length, total: items.length })}
        </span>
      </header>
      <InputGroup className="transfer__search">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('adv.transfer.search')}
          aria-label={`${t('adv.transfer.search')}：${title}`}
        />
      </InputGroup>
      <ul className="transfer__list" aria-label={title}>
        {shown.length ? (
          shown.map((item) => {
            const checkboxId = `${id}-${item.value}`
            return (
              <li key={item.value} className="transfer__item" data-disabled={disabled || item.disabled || undefined}>
                <Checkbox
                  id={checkboxId}
                  checked={selected.has(item.value)}
                  disabled={disabled || item.disabled}
                  onCheckedChange={() => toggle(item.value)}
                />
                <label htmlFor={checkboxId} className="transfer__label">
                  <span className="transfer__name">{item.label}</span>
                  {item.description ? <span className="transfer__desc">{item.description}</span> : null}
                </label>
              </li>
            )
          })
        ) : (
          <li className="transfer__empty">{t('adv.transfer.empty')}</li>
        )}
      </ul>
    </section>
  )
}

/**
 * 穿梭框：左右两栏，勾选后通过中间按钮移动。两栏各自支持搜索与全选（全选只作用于当前搜索结果）。
 * 手机上两栏上下排列，移动按钮改为横向。整体禁用时仍可搜索，方便查看已分配了哪些。
 */
export function Transfer({
  items,
  value,
  onChange,
  titles,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  items: TransferItem[]
  value: string[]
  onChange: (value: string[]) => void
  titles?: [string, string]
} & FormControlProps) {
  const { t } = useI18n()
  const [leftSelected, setLeftSelected] = useState<Set<string>>(new Set())
  const [rightSelected, setRightSelected] = useState<Set<string>>(new Set())
  const target = new Set(value)
  const left = items.filter((item) => !target.has(item.value))
  const right = items.filter((item) => target.has(item.value))

  const [sourceTitle, targetTitle] = titles ?? [t('adv.transfer.source'), t('adv.transfer.target')]

  return (
    <div
      role="group"
      data-slot="control-group"
      aria-label={`${sourceTitle} / ${targetTitle}`}
      aria-disabled={disabled || undefined}
      // group 不支持 aria-invalid，错误由 aria-describedby 朗读，data-invalid 供样式和焦点定位使用
      data-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="transfer"
    >
      <TransferPanel
        title={sourceTitle}
        items={left}
        selected={leftSelected}
        onSelectedChange={setLeftSelected}
        disabled={disabled}
      />
      <div className="transfer__actions">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t('adv.transfer.moveRight')}
          disabled={disabled || !leftSelected.size}
          onClick={() => {
            onChange([...value, ...leftSelected])
            setLeftSelected(new Set())
          }}
        >
          <ChevronRightIcon className="transfer__arrow" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t('adv.transfer.moveLeft')}
          disabled={disabled || !rightSelected.size}
          onClick={() => {
            onChange(value.filter((v) => !rightSelected.has(v)))
            setRightSelected(new Set())
          }}
        >
          <ChevronLeftIcon className="transfer__arrow" />
        </Button>
      </div>
      <TransferPanel
        title={targetTitle}
        items={right}
        selected={rightSelected}
        onSelectedChange={setRightSelected}
        disabled={disabled}
      />
    </div>
  )
}
