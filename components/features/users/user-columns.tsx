'use client'

import type { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from 'lucide-react'

import { SelectAllCheckbox, SelectRowCheckbox } from '@/components/data-table/data-table-parts'
import { StatusBadge, type StatusTone } from '@/components/common/status-badge'
import { LocalDate } from '@/components/datetime/local-date'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatDate, formatRelative, getInitials } from '@/lib/format'
import type { Translate } from '@/lib/i18n'
import type { Locale } from '@/lib/preferences/config'
import type { QueryField } from '@/lib/table/query'
import { DEPARTMENTS, USER_ROLES, USER_STATUSES, type User, type UserStatus } from '@/lib/users/schema'

export const statusTone: Record<UserStatus, StatusTone> = {
  active: 'success',
  invited: 'info',
  suspended: 'danger',
}

type ColumnOptions = {
  t: Translate
  locale: Locale
  /** 没有对应权限时不传，菜单项不显示；两个都不传则没有操作列 */
  onEdit?: (user: User) => void
  onDelete?: (user: User) => void
}

/**
 * 列定义约定：
 * - header 写纯文本，表格自动生成列菜单（排序 / 复制本列 / 隐藏）与列宽手柄
 * - meta.label   列名（列设置、高级筛选、复制表头）
 * - meta.filter  声明后出现在「高级筛选」中
 * - meta.copy    复制 / 导出时的文本（枚举值转为可读文案）
 * - meta.utility 勾选框、操作列等非数据列
 * - meta.sticky  横向滚动时固定在左侧
 */
export function getUserColumns({ t, locale, onEdit, onDelete }: ColumnOptions): ColumnDef<User, unknown>[] {
  const role = (value: User['role']) => t(`users.roles.${value}`)
  const status = (value: User['status']) => t(`users.statuses.${value}`)
  const department = (value: User['department']) => t(`users.departments.${value}`)

  const columns: ColumnDef<User, unknown>[] = [
    {
      id: 'select',
      header: ({ table }) => <SelectAllCheckbox table={table} />,
      cell: ({ row }) => <SelectRowCheckbox checked={row.getIsSelected()} onChange={row.toggleSelected} />,
      size: 44,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      meta: { className: 'data-table__cell--select', utility: true, sticky: true },
    },
    {
      accessorKey: 'name',
      header: t('users.fields.name'),
      size: 260,
      minSize: 160,
      cell: ({ row }) => (
        <div className="cell-identity">
          <Avatar size="sm">
            <AvatarFallback>{getInitials(row.original.name)}</AvatarFallback>
          </Avatar>
          <div className="cell-identity__text">
            <span className="cell-identity__primary" title={row.original.name}>
              {row.original.name}
            </span>
            <span className="cell-identity__secondary" title={row.original.email}>
              {row.original.email}
            </span>
          </div>
        </div>
      ),
      enableHiding: false,
      meta: { label: t('users.fields.name'), filter: { type: 'text' }, sticky: true },
    },
    {
      accessorKey: 'role',
      header: t('users.fields.role'),
      size: 120,
      filterFn: 'arrIncludesSome',
      cell: ({ row }) => (
        <Badge variant={row.original.role === 'admin' ? 'default' : 'secondary'}>{role(row.original.role)}</Badge>
      ),
      meta: {
        label: t('users.fields.role'),
        filter: { type: 'enum', options: USER_ROLES.map((value) => ({ value, label: role(value) })) },
        copy: (row) => role(row.role),
      },
    },
    {
      accessorKey: 'department',
      header: t('users.fields.department'),
      size: 140,
      cell: ({ row }) => <span className="cell-muted">{department(row.original.department)}</span>,
      meta: {
        label: t('users.fields.department'),
        filter: { type: 'enum', options: DEPARTMENTS.map((value) => ({ value, label: department(value) })) },
        copy: (row) => department(row.department),
      },
    },
    {
      accessorKey: 'status',
      header: t('users.fields.status'),
      size: 130,
      filterFn: 'arrIncludesSome',
      cell: ({ row }) => <StatusBadge tone={statusTone[row.original.status]}>{status(row.original.status)}</StatusBadge>,
      meta: {
        label: t('users.fields.status'),
        filter: { type: 'enum', options: USER_STATUSES.map((value) => ({ value, label: status(value) })) },
        copy: (row) => status(row.status),
      },
    },
    {
      accessorKey: 'phone',
      header: t('users.fields.phone'),
      size: 150,
      // 服务端只支持白名单字段排序（lib/users/list.ts 的 USER_SORT_FIELDS）
      enableSorting: false,
      cell: ({ row }) => <span className="cell-muted tabular">{row.original.phone ?? '—'}</span>,
      meta: { label: t('users.fields.phone'), filter: { type: 'text' } },
    },
    {
      accessorKey: 'lastActiveAt',
      header: t('users.fields.lastActive'),
      size: 150,
      cell: ({ row }) => (
        <span className="cell-muted tabular">
          {row.original.lastActiveAt ? formatRelative(row.original.lastActiveAt, locale) : '—'}
        </span>
      ),
      meta: {
        label: t('users.fields.lastActive'),
        filter: { type: 'date' },
        copy: (row) => (row.lastActiveAt ? formatDate(row.lastActiveAt, locale) : ''),
      },
    },
    {
      accessorKey: 'createdAt',
      header: t('users.fields.createdAt'),
      size: 140,
      cell: ({ row }) => <LocalDate value={row.original.createdAt} className="cell-muted tabular" />,
      meta: {
        label: t('users.fields.createdAt'),
        filter: { type: 'date' },
        copy: (row) => formatDate(row.createdAt, locale),
      },
    },
  ]
  if (!onEdit && !onDelete) return columns

  columns.push({
    id: 'actions',
    header: () => <span className="sr-only">{t('common.actions')}</span>,
    size: 56,
    enableHiding: false,
    enableSorting: false,
    enableResizing: false,
    meta: { className: 'data-table__cell--actions', utility: true },
    cell: ({ row }) => (
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t('table.rowActions')} />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {onEdit ? (
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => onEdit(row.original)}>
                <PencilIcon />
                {t('common.edit')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          ) : null}
          {onEdit && onDelete ? <DropdownMenuSeparator /> : null}
          {onDelete ? (
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" onClick={() => onDelete(row.original)}>
                <Trash2Icon />
                {t('common.delete')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  })
  return columns
}

/** 不作为独立列展示、但可用于高级筛选的字段 */
export function getUserExtraQueryFields(t: Translate): QueryField<User>[] {
  return [{ id: 'email', label: t('users.fields.email'), type: 'text', getValue: (user) => user.email }]
}
