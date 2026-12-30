'use client'

import { ChevronDownIcon } from 'lucide-react'
import { TreeView, type TreeNode } from '@/components/advanced/tree-view'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useControlOpen } from '@/hooks/use-control-open'
import type { FormControlProps } from '@/lib/inputs/control'

/** 从根到目标节点的标签路径；找不到返回空数组 */
export function findNodePath(nodes: TreeNode[], id: string): string[] {
  for (const node of nodes) {
    if (node.id === id) return [node.label]
    const inner = node.children ? findNodePath(node.children, id) : []
    if (inner.length) return [node.label, ...inner]
  }
  return []
}

/**
 * 树选择：在层级数据（部门、分类、目录）里选一个节点。
 * 触发按钮显示完整路径（研发中心 / 前端组），避免同名节点分不清。
 */
export function TreeSelect({
  nodes,
  value,
  onChange,
  label,
  placeholder,
  id,
  defaultExpanded,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  nodes: TreeNode[]
  value: string | null
  onChange: (id: string) => void
  label: string
  placeholder: string
  id?: string
  defaultExpanded?: string[]
} & FormControlProps) {
  const { t } = useI18n()
  const [open, setOpen] = useControlOpen(Boolean(disabled))
  const path = value ? findNodePath(nodes, value) : []

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button id={id} variant="outline" disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="tree-select__trigger" data-empty={!path.length} />}>
        <span className="tree-select__value" title={path.join(' / ')}>
          {path.length ? path.join(' / ') : placeholder}
        </span>
        <ChevronDownIcon data-icon="inline-end" />
        <span className="sr-only">{t('extras.treeSelect.hint')}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="tree-select__panel">
        <TreeView
          nodes={nodes}
          label={label}
          defaultExpanded={defaultExpanded}
          selectedId={value}
          onSelect={(next) => {
            onChange(next)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
