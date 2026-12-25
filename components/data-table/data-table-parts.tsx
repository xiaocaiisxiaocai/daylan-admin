'use client'

import type { Table } from '@tanstack/react-table'
import { SearchIcon } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Checkbox } from '@/components/ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'

export function SelectAllCheckbox<TData>({ table }: { table: Table<TData> }) {
  const { t } = useI18n()
  return (
    <Checkbox
      aria-label={t('table.selectAll')}
      checked={table.getIsAllPageRowsSelected()}
      indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(Boolean(value))}
    />
  )
}

export function SelectRowCheckbox({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  const { t } = useI18n()
  return <Checkbox aria-label={t('table.selectRow')} checked={checked} onCheckedChange={(value) => onChange(Boolean(value))} />
}

const SEARCH_DELAY = 300

/**
 * 表格搜索框：输入即时显示，停顿 300ms（或回车）后才提交。
 * `value` 是已生效的关键字，通常来自 URL，更新是异步的。因此输入内容保存在本地，
 * 并记住「已提交、尚未生效」的值：它们稍后回传时不是外部修改，不能覆盖用户正在输入的内容；
 * 其余变化（后退、分享链接、清空筛选）才同步到输入框。
 * 输入法组合期间不提交，避免用拼音去搜索。
 */
export function TableSearch({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  const { t } = useI18n()
  const [draft, setDraft] = useState(value)
  const [applied, setApplied] = useState(value)
  const [pending, setPending] = useState<string[]>([])
  const [composing, setComposing] = useState(false)

  if (value !== applied) {
    setApplied(value)
    const index = pending.lastIndexOf(value)
    setPending(index === -1 ? [] : pending.slice(index + 1))
    if (index === -1) setDraft(value)
  }

  const keyword = draft.trim()
  const dirty = keyword !== (pending.at(-1) ?? value)
  const commit = () => {
    if (!dirty) return
    setPending((current) => [...current, keyword])
    onChange(keyword)
  }
  const commitLater = useEffectEvent(commit)

  useEffect(() => {
    if (!dirty || composing) return
    const timer = setTimeout(() => commitLater(), SEARCH_DELAY)
    return () => clearTimeout(timer)
  }, [keyword, dirty, composing])

  return (
    <InputGroup className="data-table__search">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        value={draft}
        placeholder={placeholder ?? t('table.searchPlaceholder')}
        aria-label={placeholder ?? t('table.searchPlaceholder')}
        onChange={(event) => setDraft(event.target.value)}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229) commit()
        }}
      />
    </InputGroup>
  )
}
