'use client'

import type { ColumnOrderState, ColumnSizingState, VisibilityState } from '@tanstack/react-table'
import { useCallback, useMemo, useSyncExternalStore } from 'react'

import type { Query } from '@/lib/table/query'

import type { DataTableDensity } from './types'

/**
 * 表格视图设置（列显示、列顺序、列宽、行高、已保存筛选）按 tableId 存于本机。
 * 这些是纯界面偏好、不含业务数据，因此使用 localStorage 即可；
 * 若需跨设备同步，把 read/write 换成用户偏好接口即可，组件无需改动。
 */

export type SavedQuery = { name: string; query: Query }

export type TableView = {
  visibility?: VisibilityState
  order?: ColumnOrderState
  sizing?: ColumnSizingState
  density?: DataTableDensity
  savedQueries?: SavedQuery[]
}

const PREFIX = 'admin-table-view:'
const listeners = new Set<() => void>()

function read(key: string): string {
  try {
    return localStorage.getItem(PREFIX + key) ?? ''
  } catch {
    return ''
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(PREFIX)) callback()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', onStorage)
  }
}

export function useTableView(tableId: string) {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(tableId),
    () => '',
  )

  const view = useMemo<TableView>(() => {
    if (!raw) return {}
    try {
      return JSON.parse(raw) as TableView
    } catch {
      return {}
    }
  }, [raw])

  const update = useCallback(
    (patch: Partial<TableView> | ((current: TableView) => Partial<TableView>)) => {
      let current: TableView = {}
      try {
        current = JSON.parse(read(tableId) || '{}') as TableView
      } catch {
        current = {}
      }
      const next = { ...current, ...(typeof patch === 'function' ? patch(current) : patch) }
      try {
        localStorage.setItem(PREFIX + tableId, JSON.stringify(next))
      } catch {
        // 隐私模式 / 存储已满：设置仅在本次会话生效
      }
      for (const listener of listeners) listener()
    },
    [tableId],
  )

  const reset = useCallback(() => {
    try {
      const saved = (JSON.parse(read(tableId) || '{}') as TableView).savedQueries
      localStorage.setItem(PREFIX + tableId, JSON.stringify(saved ? { savedQueries: saved } : {}))
    } catch {
      // ignore
    }
    for (const listener of listeners) listener()
  }, [tableId])

  return { view, update, reset }
}
