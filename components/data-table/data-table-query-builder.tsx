'use client'

import { BookmarkIcon, FilterIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { useI18n } from '@/components/providers/preferences-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  activeConditions,
  createConditionId,
  OPERATORS,
  VALUELESS,
  type Condition,
  type Operator,
  type Query,
  type QueryField,
} from '@/lib/table/query'

import type { SavedQuery } from './use-table-view'

type BuilderProps<TData> = {
  fields: QueryField<TData>[]
  query: Query
  onChange: (query: Query) => void
  matchedCount: number
  savedQueries: SavedQuery[]
  onSavedQueriesChange: (queries: SavedQuery[]) => void
}

/**
 * 自定义查询构建器
 * 条件 = 字段 + 运算符 + 值，多个条件按「全部 / 任一」组合；边编辑边生效，未填完的条件不参与筛选。
 * 运算符随字段类型变化（文本 / 数字 / 枚举 / 日期），切换字段时自动重置为该类型的默认运算符。
 */
export function DataTableQueryBuilder<TData>({
  fields,
  query,
  onChange,
  matchedCount,
  savedQueries,
  onSavedQueriesChange,
}: BuilderProps<TData>) {
  const { t } = useI18n()
  const [saveName, setSaveName] = useState('')
  const active = activeConditions(query).length

  const fieldById = (id: string) => fields.find((field) => field.id === id)

  const patchCondition = (id: string, patch: Partial<Condition>) =>
    onChange({ ...query, conditions: query.conditions.map((c) => (c.id === id ? { ...c, ...patch } : c)) })

  const addCondition = () => {
    const field = fields[0]
    if (!field) return
    onChange({
      ...query,
      conditions: [...query.conditions, { id: createConditionId(), field: field.id, operator: OPERATORS[field.type][0] }],
    })
  }

  const removeCondition = (id: string) =>
    onChange({ ...query, conditions: query.conditions.filter((condition) => condition.id !== id) })

  const saveCurrent = () => {
    const name = saveName.trim()
    if (!name || !active) return
    onSavedQueriesChange([...savedQueries.filter((item) => item.name !== name), { name, query }])
    setSaveName('')
    toast.success(t('table.query.savedToast', { name }))
  }

  return (
    <div className="query-actions">
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          <FilterIcon data-icon="inline-start" />
          {t('table.query.button')}
          {active ? (
            <Badge variant="secondary" className="query-actions__count">
              {active}
            </Badge>
          ) : null}
        </PopoverTrigger>
        <PopoverContent align="end" className="query-builder">
          <header className="query-builder__header">
            <h2 className="query-builder__title">{t('table.query.title')}</h2>
            <span className="query-builder__matched tabular">{t('table.query.matched', { count: matchedCount })}</span>
          </header>

          <div className="query-builder__combinator">
            <span>{t('table.query.match')}</span>
            <ToggleGroup
              variant="outline"
              size="sm"
              value={[query.combinator]}
              onValueChange={(next) => next[0] && onChange({ ...query, combinator: next[0] as Query['combinator'] })}
              aria-label={t('table.query.match')}
            >
              <ToggleGroupItem value="and">{t('table.query.all')}</ToggleGroupItem>
              <ToggleGroupItem value="or">{t('table.query.any')}</ToggleGroupItem>
            </ToggleGroup>
          </div>

          {query.conditions.length ? (
            <ol className="query-builder__list">
              {query.conditions.map((condition, index) => {
                const field = fieldById(condition.field) ?? fields[0]
                if (!field) return null
                return (
                  <li key={condition.id} className="query-row">
                    <span className="query-row__joiner" aria-hidden="true">
                      {index === 0 ? '' : query.combinator === 'and' ? t('table.query.and') : t('table.query.or')}
                    </span>
                    <ConditionEditor
                      condition={condition}
                      field={field}
                      fields={fields}
                      onChange={(patch) => patchCondition(condition.id, patch)}
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="query-row__remove"
                      aria-label={t('table.query.remove')}
                      onClick={() => removeCondition(condition.id)}
                    >
                      <XIcon />
                    </Button>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="query-builder__empty">{t('table.query.empty')}</p>
          )}

          {query.conditions.length > active ? (
            <p className="query-builder__hint">{t('table.query.incomplete')}</p>
          ) : null}

          <footer className="query-builder__footer">
            <Button variant="outline" size="sm" onClick={addCondition}>
              <PlusIcon data-icon="inline-start" />
              {t('table.query.add')}
            </Button>
            {query.conditions.length ? (
              <Button variant="ghost" size="sm" onClick={() => onChange({ ...query, conditions: [] })}>
                {t('table.query.clear')}
              </Button>
            ) : null}
          </footer>

          {active ? (
            <form
              className="query-builder__save"
              onSubmit={(event) => {
                event.preventDefault()
                saveCurrent()
              }}
            >
              <Input
                value={saveName}
                onChange={(event) => setSaveName(event.target.value)}
                placeholder={t('table.query.savePlaceholder')}
                aria-label={t('table.query.saveName')}
                maxLength={30}
              />
              <Button type="submit" size="sm" variant="secondary" disabled={!saveName.trim()}>
                <BookmarkIcon data-icon="inline-start" />
                {t('table.query.save')}
              </Button>
            </form>
          ) : null}
        </PopoverContent>
      </Popover>

      {savedQueries.length ? (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label={t('table.query.saved')} />}>
            <BookmarkIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="query-saved">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('table.query.saved')}</DropdownMenuLabel>
              {savedQueries.map((item) => (
                <DropdownMenuItem key={item.name} onClick={() => onChange(item.query)} className="query-saved__item">
                  <span className="query-saved__name">{item.name}</span>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={t('table.query.deleteSaved', { name: item.name })}
                    onClick={(event) => {
                      event.stopPropagation()
                      onSavedQueriesChange(savedQueries.filter((saved) => saved.name !== item.name))
                    }}
                  >
                    <Trash2Icon />
                  </Button>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}

function ConditionEditor<TData>({
  condition,
  field,
  fields,
  onChange,
}: {
  condition: Condition
  field: QueryField<TData>
  fields: QueryField<TData>[]
  onChange: (patch: Partial<Condition>) => void
}) {
  const { t } = useI18n()
  const operators = OPERATORS[field.type]
  const needsValue = !VALUELESS.includes(condition.operator)
  const inputType = field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'

  return (
    <div className="query-row__fields">
      <Select
        value={field.id}
        onValueChange={(id) => {
          const next = fields.find((item) => item.id === id)
          if (next) onChange({ field: next.id, operator: OPERATORS[next.type][0], value: undefined, value2: undefined })
        }}
        items={fields.map((item) => ({ value: item.id, label: item.label }))}
      >
        <SelectTrigger size="sm" className="query-row__field" aria-label={t('table.query.field')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {fields.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        value={condition.operator}
        onValueChange={(operator) => operator && onChange({ operator: operator as Operator })}
        items={operators.map((op) => ({ value: op, label: t(`table.query.ops.${op}`) }))}
      >
        <SelectTrigger size="sm" className="query-row__operator" aria-label={t('table.query.operator')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {operators.map((op) => (
              <SelectItem key={op} value={op}>
                {t(`table.query.ops.${op}`)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {!needsValue ? null : field.type === 'enum' ? (
        <ToggleGroup
          multiple
          variant="outline"
          size="sm"
          className="query-row__options"
          value={Array.isArray(condition.value) ? condition.value : []}
          onValueChange={(value) => onChange({ value })}
          aria-label={t('table.query.value')}
        >
          {field.options?.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value}>
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : (
        <div className="query-row__value">
          <Input
            type={inputType}
            inputMode={field.type === 'number' ? 'decimal' : undefined}
            value={typeof condition.value === 'string' ? condition.value : ''}
            onChange={(event) => onChange({ value: event.target.value })}
            aria-label={t('table.query.value')}
            placeholder={t('table.query.value')}
          />
          {condition.operator === 'between' ? (
            <>
              <span className="query-row__to">{t('table.query.to')}</span>
              <Input
                type={inputType}
                inputMode={field.type === 'number' ? 'decimal' : undefined}
                value={condition.value2 ?? ''}
                onChange={(event) => onChange({ value2: event.target.value })}
                aria-label={t('table.query.valueTo')}
                placeholder={t('table.query.valueTo')}
              />
            </>
          ) : null}
        </div>
      )}
    </div>
  )
}

/** 已生效的条件以「标签」展示在工具栏下方，可逐个移除 */
export function DataTableQueryChips<TData>({
  fields,
  query,
  onChange,
}: {
  fields: QueryField<TData>[]
  query: Query
  onChange: (query: Query) => void
}) {
  const { t } = useI18n()
  const conditions = activeConditions(query)
  if (!conditions.length) return null

  const describe = (condition: Condition) => {
    const field = fields.find((item) => item.id === condition.field)
    if (!field) return ''
    const op = t(`table.query.ops.${condition.operator}`)
    if (VALUELESS.includes(condition.operator)) return `${field.label} ${op}`
    const values = Array.isArray(condition.value) ? condition.value : [condition.value ?? '']
    const shown = values
      .map((value) => field.options?.find((option) => option.value === value)?.label ?? value)
      .join('、')
    return condition.operator === 'between'
      ? `${field.label} ${op} ${shown} ${t('table.query.to')} ${condition.value2}`
      : `${field.label} ${op} ${shown}`
  }

  return (
    <ul className="query-chips" aria-label={t('table.query.title')}>
      {conditions.map((condition, index) => {
        const label = describe(condition)
        return (
          <li key={condition.id} className="query-chips__item">
            {index > 0 ? (
              <span className="query-chips__joiner">
                {query.combinator === 'and' ? t('table.query.and') : t('table.query.or')}
              </span>
            ) : null}
            <Badge variant="outline" className="query-chip" title={label}>
              <span className="query-chip__text">{label}</span>
              <button
                type="button"
                className="query-chip__remove"
                aria-label={t('table.query.removeChip', { label })}
                onClick={() => onChange({ ...query, conditions: query.conditions.filter((c) => c.id !== condition.id) })}
              >
                <XIcon aria-hidden="true" />
              </button>
            </Badge>
          </li>
        )
      })}
      <li>
        <Button variant="ghost" size="xs" onClick={() => onChange({ ...query, conditions: [] })}>
          {t('table.query.clear')}
        </Button>
      </li>
    </ul>
  )
}
