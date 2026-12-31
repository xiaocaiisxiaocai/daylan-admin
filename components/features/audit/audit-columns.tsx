import type { ColumnDef } from '@tanstack/react-table'

import { StatusBadge } from '@/components/common/status-badge'
import { LocalDate } from '@/components/datetime/local-date'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { AuditEntry } from '@/lib/audit/schema'
import { formatDate } from '@/lib/format'
import type { Translate } from '@/lib/i18n'
import type { Locale } from '@/lib/preferences/config'

import { actionTone, changesText, targetText } from './describe'

/** 日志固定从新到旧，各列都不提供排序 */
export function getAuditColumns({ t, locale, onOpen }: { t: Translate; locale: Locale; onOpen: (entry: AuditEntry) => void }): ColumnDef<AuditEntry, unknown>[] {
  return [
    {
      accessorKey: 'at',
      header: t('audit.fields.at'),
      size: 170,
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => <LocalDate value={row.original.at} withTime className="cell-muted tabular" />,
      meta: { label: t('audit.fields.at'), copy: (row) => formatDate(row.at, locale, true) },
    },
    {
      accessorKey: 'action',
      header: t('audit.fields.action'),
      size: 140,
      enableSorting: false,
      cell: ({ row }) => <StatusBadge tone={actionTone[row.original.action]}>{t(`audit.actions.${row.original.action}`)}</StatusBadge>,
      meta: { label: t('audit.fields.action'), copy: (row) => t(`audit.actions.${row.action}`) },
    },
    {
      id: 'target',
      accessorFn: (row) => targetText(row, t),
      header: t('audit.fields.target'),
      size: 220,
      enableSorting: false,
      cell: ({ row }) => {
        const { targets, count } = row.original
        const text = targetText(row.original, t)
        return (
          <div className="cell-identity__text">
            <span className="cell-identity__primary" title={text}>
              {text}
            </span>
            {count === 1 ? (
              <span className="cell-identity__secondary" title={targets[0].email}>
                {targets[0].email}
              </span>
            ) : null}
          </div>
        )
      },
      meta: { label: t('audit.fields.target'), copy: (row) => (row.count === 1 ? `${row.targets[0].name} <${row.targets[0].email}>` : targetText(row, t)) },
    },
    {
      id: 'changes',
      accessorFn: (row) => changesText(row, t, locale),
      header: t('audit.fields.changes'),
      size: 220,
      enableSorting: false,
      cell: ({ row }) => {
        const text = changesText(row.original, t, locale)
        return (
          <span className="audit__changes" title={text || undefined}>
            {text || '—'}
          </span>
        )
      },
      meta: { label: t('audit.fields.changes'), copy: (row) => changesText(row, t, locale) },
    },
    {
      accessorKey: 'actor',
      header: t('audit.fields.actor'),
      size: 120,
      enableSorting: false,
      cell: ({ row }) => <Badge variant="secondary">{t(`users.roles.${row.original.actor}`)}</Badge>,
      meta: { label: t('audit.fields.actor'), copy: (row) => t(`users.roles.${row.actor}`) },
    },
    {
      id: 'detail',
      header: () => <span className="sr-only">{t('common.actions')}</span>,
      size: 88,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          aria-label={t('audit.openDetail', { action: t(`audit.actions.${row.original.action}`), target: targetText(row.original, t) })}
          onClick={() => onOpen(row.original)}
        >
          {t('audit.detail')}
        </Button>
      ),
      meta: { utility: true },
    },
  ]
}
