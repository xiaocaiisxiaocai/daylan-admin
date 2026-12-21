'use client'

import { ChevronRightIcon, FileIcon, FolderIcon, FolderOpenIcon } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'

export type TreeNode = { id: string; label: string; children?: TreeNode[] }

type FlatNode = { node: TreeNode; level: number; parentId: string | null }

function collectIds(node: TreeNode): string[] {
  return [node.id, ...(node.children ?? []).flatMap(collectIds)]
}

/**
 * 树形控件（WAI-ARIA Tree 模式）
 * 键盘：↑↓ 移动、→ 展开 / 进入子级、← 收起 / 回到父级、Home / End 首尾、空格勾选、Enter 展开。
 * 勾选：父节点勾选会级联到全部子孙；子节点部分勾选时父节点显示半选。
 */
export function TreeView({
  nodes,
  label,
  checkable = false,
  defaultExpanded = [],
  checked: controlledChecked,
  onCheckedChange,
  selectedId,
  onSelect,
}: {
  nodes: TreeNode[]
  label: string
  checkable?: boolean
  defaultExpanded?: string[]
  checked?: string[]
  onCheckedChange?: (ids: string[]) => void
  /** 单选模式：传入 onSelect 后，点击节点即选中（分支节点用左侧箭头展开收起） */
  selectedId?: string | null
  onSelect?: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded))
  const [innerChecked, setInnerChecked] = useState<string[]>([])
  const checked = useMemo(() => new Set(controlledChecked ?? innerChecked), [controlledChecked, innerChecked])
  const [focusedId, setFocusedId] = useState<string | null>(nodes[0]?.id ?? null)
  const itemRefs = useRef(new Map<string, HTMLDivElement>())

  const visible = useMemo(() => {
    const list: FlatNode[] = []
    const walk = (items: TreeNode[], level: number, parentId: string | null) => {
      for (const node of items) {
        list.push({ node, level, parentId })
        if (node.children?.length && expanded.has(node.id)) walk(node.children, level + 1, node.id)
      }
    }
    walk(nodes, 1, null)
    return list
  }, [nodes, expanded])

  const setChecked = (next: Set<string>) => {
    const ids = [...next]
    if (!controlledChecked) setInnerChecked(ids)
    onCheckedChange?.(ids)
  }

  const stateOf = (node: TreeNode): boolean | 'mixed' => {
    if (!node.children?.length) return checked.has(node.id)
    const leaves = collectIds(node).filter((id) => id !== node.id)
    const count = leaves.filter((id) => checked.has(id)).length
    if (count === 0) return false
    return count === leaves.length ? true : 'mixed'
  }

  const toggleCheck = (node: TreeNode) => {
    const ids = collectIds(node)
    const next = new Set(checked)
    const on = stateOf(node) !== true
    for (const id of ids) {
      if (on) next.add(id)
      else next.delete(id)
    }
    setChecked(next)
  }

  const toggleExpand = (id: string, force?: boolean) =>
    setExpanded((current) => {
      const next = new Set(current)
      if (force ?? !next.has(id)) next.add(id)
      else next.delete(id)
      return next
    })

  const focus = (id: string | undefined) => {
    if (!id) return
    setFocusedId(id)
    itemRefs.current.get(id)?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent, flat: FlatNode, index: number) => {
    const { node } = flat
    const hasChildren = Boolean(node.children?.length)
    const isOpen = expanded.has(node.id)
    const keys: Record<string, () => void> = {
      ArrowDown: () => focus(visible[index + 1]?.node.id),
      ArrowUp: () => focus(visible[index - 1]?.node.id),
      Home: () => focus(visible[0]?.node.id),
      End: () => focus(visible.at(-1)?.node.id),
      ArrowRight: () => {
        if (hasChildren && !isOpen) toggleExpand(node.id, true)
        else if (hasChildren) focus(visible[index + 1]?.node.id)
      },
      ArrowLeft: () => {
        if (hasChildren && isOpen) toggleExpand(node.id, false)
        else focus(flat.parentId ?? undefined)
      },
      Enter: () => (onSelect ? onSelect(node.id) : hasChildren && toggleExpand(node.id)),
      ' ': () =>
        checkable ? toggleCheck(node) : onSelect ? onSelect(node.id) : hasChildren && toggleExpand(node.id),
    }
    const handler = keys[event.key]
    if (handler) {
      event.preventDefault()
      handler()
    }
  }

  return (
    <div role="tree" aria-label={label} aria-multiselectable={checkable || undefined} className="tree">
      {visible.map((flat, index) => {
        const { node, level } = flat
        const hasChildren = Boolean(node.children?.length)
        const isOpen = expanded.has(node.id)
        const state = stateOf(node)
        const Icon = hasChildren ? (isOpen ? FolderOpenIcon : FolderIcon) : FileIcon
        return (
          <div
            key={node.id}
            ref={(element) => {
              if (element) itemRefs.current.set(node.id, element)
              else itemRefs.current.delete(node.id)
            }}
            role="treeitem"
            aria-level={level}
            aria-expanded={hasChildren ? isOpen : undefined}
            aria-checked={checkable ? state : undefined}
            aria-selected={checkable ? undefined : onSelect ? selectedId === node.id : focusedId === node.id}
            tabIndex={focusedId === node.id ? 0 : -1}
            className="tree__item"
            data-selected={(onSelect && selectedId === node.id) || undefined}
            style={{ '--tree-level': level - 1 } as React.CSSProperties}
            onKeyDown={(event) => onKeyDown(event, flat, index)}
            onFocus={() => setFocusedId(node.id)}
            onClick={() => {
              setFocusedId(node.id)
              if (onSelect) onSelect(node.id)
              else if (hasChildren) toggleExpand(node.id)
              else if (checkable) toggleCheck(node)
            }}
          >
            <span
              className="tree__toggle"
              data-open={isOpen}
              aria-hidden="true"
              onClick={
                onSelect && hasChildren
                  ? (event) => {
                      event.stopPropagation()
                      toggleExpand(node.id)
                    }
                  : undefined
              }
            >
              {hasChildren ? <ChevronRightIcon /> : null}
            </span>
            {checkable ? (
              <Checkbox
                tabIndex={-1}
                aria-hidden="true"
                checked={state === true}
                indeterminate={state === 'mixed'}
                onClick={(event) => {
                  event.stopPropagation()
                  toggleCheck(node)
                }}
                className="tree__check"
              />
            ) : null}
            <Icon className="tree__icon" aria-hidden="true" />
            <span className="tree__label">{node.label}</span>
          </div>
        )
      })}
    </div>
  )
}
