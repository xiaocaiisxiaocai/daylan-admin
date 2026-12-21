'use client'

import { ListFilterIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type Option = { value: string; label: string; count?: number }

type FacetedFilterProps = {
  title: string
  options: Option[]
  value: string[]
  onChange: (value: string[]) => void
  clearLabel: string
}

/** 多选筛选器：选中项以计数徽标显示在按钮上，避免工具栏被撑开 */
export function DataTableFacetedFilter({ title, options, value, onChange, clearLabel }: FacetedFilterProps) {
  const toggle = (option: string, checked: boolean) =>
    onChange(checked ? [...value, option] : value.filter((item) => item !== option))

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="faceted-filter__trigger" />}>
        <ListFilterIcon data-icon="inline-start" />
        {title}
        {value.length ? (
          <Badge variant="secondary" className="tabular">
            {value.length}
          </Badge>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="faceted-filter__content">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{title}</DropdownMenuLabel>
          {options.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={value.includes(option.value)}
              onCheckedChange={(checked) => toggle(option.value, Boolean(checked))}
              closeOnClick={false}
            >
              <span className="faceted-filter__label">{option.label}</span>
              {option.count !== undefined ? <span className="faceted-filter__count">{option.count}</span> : null}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
        {value.length ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => onChange([])}>{clearLabel}</DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
