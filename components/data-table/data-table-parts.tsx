'use client'

import type { Table } from '@tanstack/react-table'
import { SearchIcon } from 'lucide-react'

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
  return (
    <InputGroup className="data-table__search">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        value={value}
        placeholder={placeholder ?? t('table.searchPlaceholder')}
        aria-label={placeholder ?? t('table.searchPlaceholder')}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  )
}
