'use client'

import type { ColumnDef } from '@tanstack/react-table'
import { useMemo } from 'react'

import { StatusBadge, type StatusTone } from '@/components/common/status-badge'
import { DataTable } from '@/components/data-table/data-table'
import { SelectAllCheckbox, SelectRowCheckbox } from '@/components/data-table/data-table-parts'
import type { SummaryRow, SummaryScope } from '@/components/data-table/types'
import { LocalDate } from '@/components/datetime/local-date'
import { useI18n } from '@/components/providers/preferences-provider'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatCurrency, formatDate } from '@/lib/format'
import { sumBy } from '@/lib/table/summary'

type Order = {
  id: string
  customer: string
  channel: 'direct' | 'search' | 'social' | 'referral'
  amount: number
  items: number
  status: 'paid' | 'pending' | 'refunded'
  createdAt: string
}

const CHANNELS = ['direct', 'search', 'social', 'referral'] as const
const STATUSES = ['paid', 'pending', 'refunded'] as const
const NAMES = ['杭州云栖科技', '深圳前海数智', '上海浦江设计', '北京中关村实验室', '成都天府工坊', '广州珠江贸易', '苏州园区制造', '南京紫金软件']
const tone: Record<Order['status'], StatusTone> = { paid: 'success', pending: 'info', refunded: 'danger' }

/** 确定性演示数据（固定种子），服务端与客户端渲染一致 */
function createOrders(): Order[] {
  let seed = 7
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const base = new Date('2026-11-20T10:00:00+08:00').getTime()
  return Array.from({ length: 42 }, (_, i) => ({
    id: `SO-${String(20261100 + i)}`,
    customer: NAMES[i % NAMES.length] ?? '',
    channel: CHANNELS[Math.floor(random() * CHANNELS.length)] ?? 'direct',
    amount: Math.round(random() * 48000 + 800),
    items: Math.ceil(random() * 12),
    status: STATUSES[Math.floor(random() * 3.4) % 3] ?? 'paid',
    createdAt: new Date(base - Math.floor(random() * 40) * 86_400_000).toISOString(),
  }))
}

const ORDERS = createOrders()

const PRODUCTS = ['a', 'b', 'c'] as const

/** 把订单拆成最多三行，件数与金额之和等于订单本身 */
function orderLines({ items, amount }: Order) {
  const count = Math.min(items, PRODUCTS.length)
  const quantity = Math.floor(items / count)
  const subtotal = Math.floor(amount / count)
  return PRODUCTS.slice(0, count).map((product, index) => {
    const last = index === count - 1
    return { product, quantity: last ? items - quantity * index : quantity, amount: last ? amount - subtotal * index : subtotal }
  })
}

function OrderLines({ order }: { order: Order }) {
  const { t, locale } = useI18n()
  return (
    <Table aria-label={t('table.rowDetail', { name: order.id })}>
      <TableHeader>
        <TableRow>
          <TableHead>{t('adv.orders.product')}</TableHead>
          <TableHead className="cell-number">{t('adv.orders.quantity')}</TableHead>
          <TableHead className="cell-number">{t('adv.orders.amount')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orderLines(order).map((line) => (
          <TableRow key={line.product}>
            <TableCell>{t(`adv.orders.products.${line.product}`)}</TableCell>
            <TableCell className="cell-number">{line.quantity}</TableCell>
            <TableCell className="cell-number">{formatCurrency(line.amount, locale)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** 演示：数字 / 枚举 / 日期 / 文本四种筛选类型，列宽拖拽，复制与导出，展开明细，汇总行 */
export function OrdersTableDemo() {
  const { t, locale } = useI18n()

  const columns = useMemo<ColumnDef<Order, unknown>[]>(() => {
    const channelLabel = (value: Order['channel']) => t(`dashboard.channels.${value}`)
    const statusLabel = (value: Order['status']) => t(`adv.orders.statuses.${value}`)
    return [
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
        accessorKey: 'id',
        header: t('adv.orders.id'),
        size: 150,
        cell: ({ row }) => <span className="cell-code">{row.original.id}</span>,
        meta: { label: t('adv.orders.id'), filter: { type: 'text' }, sticky: true },
      },
      {
        accessorKey: 'customer',
        header: t('adv.orders.customer'),
        size: 180,
        meta: { label: t('adv.orders.customer'), filter: { type: 'text' } },
      },
      {
        accessorKey: 'channel',
        header: t('adv.orders.channel'),
        size: 120,
        cell: ({ row }) => <span className="cell-muted">{channelLabel(row.original.channel)}</span>,
        meta: {
          label: t('adv.orders.channel'),
          filter: { type: 'enum', options: CHANNELS.map((value) => ({ value, label: channelLabel(value) })) },
          copy: (row) => channelLabel(row.channel),
        },
      },
      {
        accessorKey: 'amount',
        header: t('adv.orders.amount'),
        size: 130,
        cell: ({ row }) => <span className="cell-number">{formatCurrency(row.original.amount, locale)}</span>,
        meta: { label: t('adv.orders.amount'), filter: { type: 'number' }, className: 'cell-number' },
      },
      {
        accessorKey: 'items',
        header: t('adv.orders.items'),
        size: 90,
        cell: ({ row }) => <span className="cell-number">{row.original.items}</span>,
        meta: { label: t('adv.orders.items'), filter: { type: 'number' }, className: 'cell-number' },
      },
      {
        accessorKey: 'status',
        header: t('adv.orders.status'),
        size: 120,
        cell: ({ row }) => <StatusBadge tone={tone[row.original.status]}>{statusLabel(row.original.status)}</StatusBadge>,
        meta: {
          label: t('adv.orders.status'),
          filter: { type: 'enum', options: STATUSES.map((value) => ({ value, label: statusLabel(value) })) },
          copy: (row) => statusLabel(row.status),
        },
      },
      {
        accessorKey: 'createdAt',
        header: t('adv.orders.createdAt'),
        size: 130,
        cell: ({ row }) => <LocalDate value={row.original.createdAt} className="cell-muted tabular" />,
        meta: { label: t('adv.orders.createdAt'), filter: { type: 'date' }, copy: (row) => formatDate(row.createdAt, locale) },
      },
    ]
  }, [locale, t])

  const summary = ({ pageRows, allRows }: SummaryScope<Order>): SummaryRow[] => {
    const row = (id: string, label: string, rows: Order[]): SummaryRow => ({
      id,
      label,
      cells: { amount: formatCurrency(sumBy(rows, (order) => order.amount), locale), items: sumBy(rows, (order) => order.items) },
    })
    return [row('page', t('adv.orders.pageTotal'), pageRows), row('all', t('adv.orders.total'), allRows ?? [])]
  }

  return (
    <DataTable
      tableId="showcase-orders"
      exportName="orders"
      columns={columns}
      data={ORDERS}
      getRowId={(order) => order.id}
      initialSorting={[{ id: 'createdAt', desc: true }]}
      pageSize={8}
      detail={{
        rowLabel: (order) => order.id,
        // 只有一件商品时，明细与订单行的内容相同
        canExpand: (order) => order.items > 1,
        render: (order) => <OrderLines order={order} />,
      }}
      summary={summary}
    />
  )
}
