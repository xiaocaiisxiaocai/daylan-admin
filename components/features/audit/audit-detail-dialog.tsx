'use client'

import { DescriptionList } from '@/components/common/display'
import { useI18n } from '@/components/providers/preferences-provider'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { AuditEntry } from '@/lib/audit/schema'
import { formatDate } from '@/lib/format'

import { fieldLabel, targetText, valueText } from './describe'

/** entry 在关闭动画期间仍需保留，因此开关状态与内容分开传 */
export function AuditDetailDialog({ entry, open, onOpenChange }: { entry: AuditEntry | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t, locale } = useI18n()
  if (!entry) return null
  const hidden = entry.count - entry.targets.length
  const single = entry.count === 1 ? entry.targets[0] : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="audit-detail">
        <DialogHeader>
          <DialogTitle>{t(`audit.actions.${entry.action}`)}</DialogTitle>
          <DialogDescription>{formatDate(entry.at, locale, true)}</DialogDescription>
        </DialogHeader>
        <div className="audit-detail__body">
          <DescriptionList
            items={[
              { label: t('audit.fields.actor'), value: t(`users.roles.${entry.actor}`) },
              { label: t('audit.fields.target'), value: single ? <SingleTarget name={single.name} email={single.email} /> : targetText(entry, t) },
            ]}
          />
          {entry.changes.length ? (
            <div className="audit-detail__frame">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('audit.field')}</TableHead>
                    <TableHead>{t('audit.before')}</TableHead>
                    <TableHead>{t('audit.after')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entry.changes.map((change) => (
                    <TableRow key={change.field}>
                      <TableCell>{fieldLabel(entry.action, change.field, t)}</TableCell>
                      {'from' in change ? (
                        <>
                          <TableCell className="audit-detail__value">{valueText(change.field, change.from, t)}</TableCell>
                          <TableCell className="audit-detail__value">{valueText(change.field, change.to, t)}</TableCell>
                        </>
                      ) : (
                        <TableCell colSpan={2} className="cell-muted">
                          {t('audit.notRecorded')}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : null}
          {entry.count > 1 ? (
            <ul className="audit-detail__targets" aria-label={t('audit.fields.target')}>
              {entry.targets.map((target) => (
                <li key={target.id} className="audit-detail__target">
                  <span>{target.name}</span>
                  <span className="cell-muted">{target.email}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {hidden > 0 ? <p className="audit-detail__more">{t('audit.more', { count: hidden })}</p> : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function SingleTarget({ name, email }: { name: string; email: string }) {
  return (
    <>
      {name}
      <span className="audit-detail__email">{email}</span>
    </>
  )
}
