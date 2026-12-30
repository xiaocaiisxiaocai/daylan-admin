'use client'

import type { ColumnFiltersState, SortingState } from '@tanstack/react-table'
import { PlusIcon, Trash2Icon, UploadIcon, UsersIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { PageHeader } from '@/components/common/page-header'
import { DataTable, type ServerSideConfig } from '@/components/data-table/data-table'
import { DataTableFacetedFilter } from '@/components/data-table/data-table-faceted-filter'
import { TableSearch } from '@/components/data-table/data-table-parts'
import { useCan } from '@/components/layout/shell-context'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button, buttonVariants } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { fetchAllUsers, useUserActions, useUserList } from '@/hooks/use-users'
import { conflictOf } from '@/lib/api-client'
import { errorMessageKey } from '@/lib/error-message'
import { serializeQuery, serializeSort } from '@/lib/table/list-params'
import type { Query } from '@/lib/table/query'
import { dismissErrors, toastError } from '@/lib/toast'
import { parseUserListParams } from '@/lib/users/list'
import { USER_ROLES, USER_STATUSES, type User, type UserInput } from '@/lib/users/schema'

import { getUserColumns, getUserExtraQueryFields } from './user-columns'
import { UserFormSheet } from './user-form-sheet'

const DEFAULT_PAGE_SIZE = 10

/**
 * 列表状态与 URL 同步：页码、页大小、排序、搜索、分面、高级筛选全部在地址栏里，
 * 刷新、前进后退、分享链接都能还原；页面 URL 与 /api/users 使用同一套参数名。
 */
function useUserListState() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseUserListParams(searchParams), [searchParams])
  // 导航是异步的：连续两次修改（输入搜索后马上选角色）时，第二次必须基于第一次的结果，否则会把它覆盖掉
  const latest = useRef(searchParams.toString())
  useEffect(() => {
    latest.current = searchParams.toString()
  }, [searchParams])

  /** 除 page 外任何条件变化都会让页码回到第 1 页（否则筛选后可能停在一个不存在的页） */
  const update = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(latest.current)
      if (!('page' in patch)) next.delete('page')
      for (const [key, value] of Object.entries(patch)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      const search = next.toString()
      latest.current = search
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false })
    },
    [pathname, router],
  )

  return { params, update, wantsCreate: searchParams.get('create') === '1' }
}

export function UsersView() {
  const { t, locale } = useI18n()
  const { params, update, wantsCreate } = useUserListState()
  const list = useUserList(params)
  const actions = useUserActions()
  const can = useCan()
  const canCreate = can('users:create')
  const canUpdate = can('users:update')
  const canDelete = can('users:delete')

  const [editing, setEditing] = useState<User | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<{ users: User[]; onDeleted?: () => void } | null>(null)

  // 命令面板通过 ?create=1 唤起新建
  const formOpen = sheetOpen || (wantsCreate && canCreate)
  // 由 ?create=1 打开时（sheetOpen 为 false）一定是新建：此时 editing 可能还残留着上次编辑的用户，
  // 若直接传给表单，会变成「编辑上一个用户」并覆盖其数据
  const formUser = sheetOpen ? editing : null

  const openCreate = () => {
    setEditing(null)
    setSheetOpen(true)
  }
  const openEdit = useCallback((user: User) => {
    setEditing(user)
    setSheetOpen(true)
  }, [])
  const closeForm = (open: boolean) => {
    setSheetOpen(open)
    if (!open && wantsCreate) update({ create: null, page: params.page > 1 ? String(params.page) : null })
  }

  const columns = useMemo(
    () =>
      getUserColumns({
        t,
        locale,
        onEdit: canUpdate ? openEdit : undefined,
        onDelete: canDelete ? (user) => setPendingDelete({ users: [user] }) : undefined,
      }),
    [t, locale, openEdit, canUpdate, canDelete],
  )
  const extraQueryFields = useMemo(() => getUserExtraQueryFields(t), [t])

  const columnFilters = useMemo<ColumnFiltersState>(
    () => [
      ...(params.role.length ? [{ id: 'role', value: params.role }] : []),
      ...(params.status.length ? [{ id: 'status', value: params.status }] : []),
    ],
    [params.role, params.status],
  )
  const hasFilters = Boolean(params.q) || columnFilters.length > 0 || Boolean(serializeQuery(params.query))
  // 重置时重建搜索框，丢弃还没提交的输入，否则防抖到点后又会把它搜出来
  const [searchKey, setSearchKey] = useState(0)
  const resetFilters = () => {
    setSearchKey((key) => key + 1)
    update({ q: null, role: null, status: null, f: null })
  }

  const serverSide = useMemo<ServerSideConfig<User>>(
    () => ({
      total: list.data?.total ?? 0,
      // 以服务端实际返回的页码为准：筛选后页数变少时，服务端会回到最后一页
      pagination: { pageIndex: (list.data?.page ?? params.page) - 1, pageSize: params.pageSize },
      onPaginationChange: ({ pageIndex, pageSize }) =>
        update({
          page: pageSize === params.pageSize && pageIndex > 0 ? String(pageIndex + 1) : null,
          size: pageSize === DEFAULT_PAGE_SIZE ? null : String(pageSize),
        }),
      sorting: [{ id: params.sort.id, desc: params.sort.desc }],
      onSortingChange: (sorting: SortingState) => {
        const next = sorting[0]
        const isDefault = !next || (next.id === 'createdAt' && next.desc)
        update({ sort: isDefault ? null : serializeSort(next) })
      },
      query: params.query,
      onQueryChange: (query: Query) => update({ f: serializeQuery(query) }),
      fetchAll: () => fetchAllUsers(params),
    }),
    [list.data?.page, list.data?.total, params, update],
  )

  async function handleSubmit(input: UserInput, version: number) {
    if (formUser) {
      const user = await actions.update(formUser.id, input, version).catch((error) => {
        // 列表里也是旧数据，一并刷新
        if (conflictOf(error)) void list.mutate()
        throw error
      })
      toast.success(t('users.toasts.updated', { name: user.name }))
    } else {
      const user = await actions.create(input)
      toast.success(t('users.toasts.created', { name: user.name }))
    }
    closeForm(false)
  }

  async function handleDelete() {
    if (!pendingDelete) return
    const { users: targets, onDeleted } = pendingDelete
    dismissErrors()
    try {
      await actions.remove(targets.map((u) => u.id))
    } catch (error) {
      toastError(t(errorMessageKey(error)))
      throw error
    }
    onDeleted?.()
    toast.success(
      targets.length === 1
        ? t('users.toasts.deleted', { name: targets[0].name })
        : t('users.toasts.bulkDeleted', { count: targets.length }),
      {
        duration: 5000,
        // 撤销是重新创建，需要创建权限
        action: canCreate
          ? {
              label: t('users.toasts.undo'),
              onClick: () => void actions.restore(targets).catch((error) => toastError(t(errorMessageKey(error)))),
            }
          : undefined,
      },
    )
  }

  const deleting = pendingDelete?.users ?? []
  const createButton = canCreate ? (
    <Button onClick={openCreate}>
      <PlusIcon data-icon="inline-start" />
      {t('users.create')}
    </Button>
  ) : null

  return (
    <div className="page">
      <PageHeader
        eyebrow={t('users.eyebrow')}
        title={t('users.title')}
        description={t('users.description')}
        actions={
          canCreate ? (
            <>
              <Link href="/users/import" className={buttonVariants({ variant: 'outline' })}>
                <UploadIcon data-icon="inline-start" />
                {t('common.import')}
              </Link>
              {createButton}
            </>
          ) : null
        }
      />

      <DataTable
        tableId="users"
        exportName={t('users.title')}
        extraQueryFields={extraQueryFields}
        columns={columns}
        data={list.data?.items}
        getRowId={(user) => user.id}
        serverSide={serverSide}
        // 切换条件时 SWR 仍会给出上一份数据，此时只显示进度条，不闪成骨架屏
        isLoading={list.isLoading && !list.data}
        isValidating={list.isValidating}
        error={list.error}
        onRetry={() => list.mutate()}
        globalFilter={params.q}
        onGlobalFilterChange={(updater) => {
          const next = typeof updater === 'function' ? updater(params.q) : updater
          update({ q: next || null })
        }}
        columnFilters={columnFilters}
        initialVisibility={{ createdAt: false, phone: false }}
        onResetFilters={hasFilters ? resetFilters : undefined}
        toolbar={(table) => (
          <div className="data-table__filters">
            <TableSearch
              key={searchKey}
              value={params.q}
              onChange={(value) => table.setGlobalFilter(value)}
              placeholder={t('users.searchPlaceholder')}
            />
            <DataTableFacetedFilter
              title={t('users.fields.role')}
              clearLabel={t('common.clear')}
              value={params.role}
              onChange={(value) => update({ role: value.join(',') || null })}
              options={USER_ROLES.map((role) => ({
                value: role,
                label: t(`users.roles.${role}`),
                count: list.data?.facets.role[role] ?? 0,
              }))}
            />
            <DataTableFacetedFilter
              title={t('users.fields.status')}
              clearLabel={t('common.clear')}
              value={params.status}
              onChange={(value) => update({ status: value.join(',') || null })}
              options={USER_STATUSES.map((status) => ({
                value: status,
                label: t(`users.statuses.${status}`),
                count: list.data?.facets.status[status] ?? 0,
              }))}
            />
            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                {t('common.reset')}
              </Button>
            ) : null}
          </div>
        )}
        bulkActions={(rows, clear) =>
          canDelete ? (
            // 删除成功后才清空勾选：取消时保留，用户可以调整后再来
            <Button variant="destructive" size="sm" onClick={() => setPendingDelete({ users: rows, onDeleted: clear })}>
              <Trash2Icon data-icon="inline-start" />
              {t('common.delete')}
            </Button>
          ) : null
        }
        emptyState={
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UsersIcon />
              </EmptyMedia>
              <EmptyTitle>{t('users.emptyTitle')}</EmptyTitle>
              <EmptyDescription>{t('users.emptyDesc')}</EmptyDescription>
            </EmptyHeader>
            {createButton ? <EmptyContent>{createButton}</EmptyContent> : null}
          </Empty>
        }
      />

      <UserFormSheet open={formOpen} onOpenChange={closeForm} user={formUser} onSubmit={handleSubmit} />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={
          deleting.length === 1
            ? t('users.deleteTitle', { name: deleting[0].name })
            : t('users.bulkDeleteTitle', { count: deleting.length })
        }
        description={deleting.length === 1 ? t('users.deleteDesc') : t('users.bulkDeleteDesc')}
        requireText={deleting.length > 1 ? String(deleting.length) : undefined}
        confirmLabel={t('common.delete')}
        onConfirm={handleDelete}
      />
    </div>
  )
}
