'use client'

import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { EditableTable, type EditableColumn, type EditableTableHandle } from '@/components/data-table/editable-table'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { formatAmount } from '@/lib/inputs/format'

import { DemoBlock } from './demo-block'

type Line = {
  id: string
  product: string
  category: string
  quantity: number | null
  price: number | null
  delivery: string
  taxed: boolean
}

let sequence = 0
const createLine = (): Line => ({ id: `line-${++sequence}`, product: '', category: '', quantity: 1, price: null, delivery: '', taxed: true })

const amount = (line: Line) => (line.quantity ?? 0) * (line.price ?? 0)
const total = (rows: readonly Line[]) => rows.reduce((sum, line) => sum + amount(line), 0)

/** 采购明细：覆盖全部列类型、计算列、合计行、业务校验与提交前检查 */
export function EditableTableDemo() {
  const { t, messages, locale } = useI18n()
  const text = messages.kit.demo
  const table = useRef<EditableTableHandle<Line>>(null)
  const [lines, setLines] = useState<Line[]>(() => [
    { id: 'monitor', product: text.editableProducts[0], category: 'device', quantity: 12, price: 1299, delivery: '2026-03-10', taxed: true },
    { id: 'paper', product: text.editableProducts[1], category: 'supply', quantity: 200, price: 23.5, delivery: '2026-03-02', taxed: true },
    { id: 'install', product: text.editableProducts[2], category: 'service', quantity: 1, price: 800, delivery: '2026-03-12', taxed: false },
  ])

  const columns = useMemo<EditableColumn<Line>[]>(() => {
    const money = (value: number) => formatAmount(value, locale)
    return [
      {
        key: 'product',
        header: text.editableColumns.product,
        type: 'text',
        required: true,
        validate: (value, row, rows) => (rows.some((other) => other.id !== row.id && other.product === value) ? text.editableDuplicate : undefined),
        summary: () => text.editableTotal,
      },
      {
        key: 'category',
        header: text.editableColumns.category,
        type: 'select',
        required: true,
        options: (['device', 'supply', 'service'] as const).map((value) => ({ value, label: text.editableCategories[value] })),
      },
      { key: 'quantity', header: text.editableColumns.quantity, type: 'number', required: true, min: 1, max: 9999, width: 110 },
      { key: 'price', header: text.editableColumns.price, type: 'number', required: true, min: 0, decimals: 2 },
      { key: 'amount', header: text.editableColumns.amount, type: 'computed', numeric: true, value: (line) => money(amount(line)), summary: (rows) => money(total(rows)) },
      { key: 'delivery', header: text.editableColumns.delivery, type: 'date' },
      { key: 'taxed', header: text.editableColumns.taxed, type: 'checkbox' },
    ]
  }, [text, locale])

  const save = () => {
    const rows = table.current?.validate()
    if (rows) toast.success(t('kit.demo.editableSaved', { count: rows.length, total: formatAmount(total(rows), locale) }))
  }

  return (
    <DemoBlock title="EditableTable" layout="stack" wide code="<EditableTable ref label rows columns onChange createRow maxRows={50} />">
      <p className="demo__hint">{t('kit.demo.editableHint')}</p>
      <EditableTable ref={table} label={t('kit.demo.editableLabel')} rows={lines} columns={columns} onChange={setLines} createRow={createLine} maxRows={50} />
      <div className="demo__toolbar">
        <Button onClick={save}>{t('kit.demo.editableSave')}</Button>
      </div>
    </DemoBlock>
  )
}
