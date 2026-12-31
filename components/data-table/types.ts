import type { RowData } from '@tanstack/react-table'

import type { FieldType, QueryFieldOption } from '@/lib/table/query'

/**
 * 列元信息（通过模块扩展让 columnDef.meta 获得类型提示，无需 as 断言）
 *
 * 列定义示例：
 *   {
 *     accessorKey: 'status',
 *     header: '状态',
 *     size: 130,
 *     meta: {
 *       label: '状态',
 *       filter: { type: 'enum', options: [...] },   // 出现在高级筛选中
 *       copy: (row) => statusLabel(row.status),       // 复制/导出时的文本
 *     },
 *   }
 */
declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** 列显示名：用于列设置、高级筛选、复制表头、读屏 */
    label?: string
    /** 附加到 <th>/<td> 的语义 class */
    className?: string
    /** 声明后该列出现在高级筛选字段中 */
    filter?: { type: FieldType; options?: QueryFieldOption[] }
    /** 复制 / 导出时该列的文本；不提供时使用原始值 */
    copy?: (row: TData) => string
    /** 横向滚动时固定在左侧（手机上保持标识列可见） */
    sticky?: boolean
    /** 不参与复制 / 导出（勾选框、操作列） */
    utility?: boolean
  }
}

/** 展开行：点行首的箭头，在该行下方显示明细 */
export type RowDetail<TData> = {
  /** 展开时才渲染。明细需要另外请求时，在返回的组件里自己加载 */
  render: (row: TData) => React.ReactNode
  /** 这一行的名称，读屏器用来区分各行的展开按钮 */
  rowLabel: (row: TData) => string
  /** 返回 false 的行没有展开按钮；默认都可以展开 */
  canExpand?: (row: TData) => boolean
}

export type SummaryScope<TData> = {
  /** 当前页的行 */
  pageRows: TData[]
  /** 筛选后的全部行。服务端模式下表格只有当前页，这里是 null：全部合计必须由接口返回，不能拿当前页冒充 */
  allRows: TData[] | null
}

export type SummaryRow = {
  id: string
  /** 显示在第一个数据列，例如「合计」 */
  label: string
  /** 列 id → 汇总内容；隐藏的列不显示 */
  cells: Partial<Record<string, React.ReactNode>>
}

export type DataTableDensity = 'comfortable' | 'compact'
