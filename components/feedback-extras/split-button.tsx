'use client'

import { ChevronDownIcon } from 'lucide-react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type SplitButtonItem = { label: string; onClick: () => void; destructive?: boolean; icon?: React.ReactNode }

/**
 * 分体按钮：左侧是最常用的默认操作，右侧箭头展开其余同类操作（保存 ▾ 另存为 / 保存并关闭）。
 * 危险项自动排在分隔线之后，并使用危险色。
 */
export function SplitButton({
  label,
  onClick,
  items,
  variant = 'default',
}: {
  label: string
  onClick: () => void
  items: SplitButtonItem[]
  variant?: 'default' | 'outline' | 'secondary'
}) {
  const { t } = useI18n()
  const safe = items.filter((item) => !item.destructive)
  const danger = items.filter((item) => item.destructive)

  return (
    <ButtonGroup>
      <Button variant={variant} onClick={onClick}>
        {label}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant={variant} size="icon" aria-label={t('extras.split.more')} />}>
          <ChevronDownIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            {safe.map((item) => (
              <DropdownMenuItem key={item.label} onClick={item.onClick}>
                {item.icon}
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          {danger.length ? <DropdownMenuSeparator /> : null}
          <DropdownMenuGroup>
            {danger.map((item) => (
              <DropdownMenuItem key={item.label} variant="destructive" onClick={item.onClick}>
                {item.icon}
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  )
}
