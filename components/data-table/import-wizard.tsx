'use client'

import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { Result } from '@/components/advanced/result'
import { Steps } from '@/components/common/display'
import { FileUpload } from '@/components/common/file-upload'
import { EditableTable, type EditableColumn } from '@/components/data-table/editable-table'
import { LoadingOverlay } from '@/components/feedback-extras/loading-overlay'
import { Segmented } from '@/components/form-controls/segmented'
import { useI18n } from '@/components/providers/preferences-provider'
import { useConfirmLeave, useUnsavedChanges } from '@/components/providers/unsaved-changes'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldError } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { errorMessageKey } from '@/lib/error-message'
import type { Translate } from '@/lib/i18n'
import { decodeCsv, parseCsvTable, type CsvError, type CsvTable } from '@/lib/import/csv'
import {
  addRejected,
  autoMap,
  buildRows,
  cellIssue,
  findDuplicates,
  findIssues,
  mergeRows,
  toRecord,
  unmappedRequired,
  type CellIssue,
  type Duplicates,
  type ImportField,
  type ImportIssue,
  type ImportMapping,
  type ImportRecord,
  type ImportRow,
  type Rejected,
} from '@/lib/import/rows'
import { downloadCsv } from '@/lib/table/clipboard'
import { dismissErrors, toastError } from '@/lib/toast'

const MAX_FILE_SIZE = 5 * 1024 * 1024
/** 每一格都是真实的输入控件，一次显示几百行会明显变慢 */
const PAGE_SIZE = 50

type Step = 'upload' | 'map' | 'review' | 'done'
const STEPS: Step[] = ['upload', 'map', 'review', 'done']

export type ImportWizardProps = {
  /** 请保持引用稳定（useMemo），否则每次修改都会重画整张表 */
  fields: readonly ImportField[]
  /** 下载的模板与「未导入的行」的文件名 */
  fileName: string
  maxRows: number
  /** 只检查不写入，返回服务端才知道的问题（如邮箱已被使用） */
  onCheck: (records: ImportRecord[]) => Promise<ImportIssue[]>
  /** 写入全部数据。有问题时返回原因，并且一条都不能写入；成功返回空数组 */
  onImport: (records: ImportRecord[]) => Promise<ImportIssue[]>
  /** 完成页的操作，例如「查看列表」 */
  doneActions?: React.ReactNode
}

function describeFileError(error: CsvError, maxRows: number, t: Translate) {
  switch (error.code) {
    case 'quote':
      return t('importer.errors.quote', { line: error.line })
    case 'columns':
      return t('importer.errors.columns', { lines: error.lines.slice(0, 5).join(', '), count: error.lines.length })
    case 'tooMany':
      return t('importer.errors.tooMany', { count: error.count, max: maxRows })
    default:
      return t(`importer.errors.${error.code}`)
  }
}

function describeIssue(issue: CellIssue, t: Translate) {
  switch (issue.code) {
    case 'required':
      return t('kit.editable.errors.required')
    case 'option':
      return t('importer.issues.option', { value: issue.value })
    case 'duplicate':
      return t('importer.issues.duplicate', { line: issue.line })
    case 'message':
      return issue.message
  }
}

/**
 * CSV 导入向导：上传 → 对应列 → 检查并就地修正 → 完成。
 * 与业务无关：字段、校验和提交由调用方提供，参考 components/features/users/user-import-view.tsx。
 */
export function ImportWizard({ fields, fileName, maxRows, onCheck, onImport, doneActions }: ImportWizardProps) {
  const { t } = useI18n()
  const [step, setStep] = useState<Step>('upload')
  const [busy, setBusy] = useState<'check' | 'import' | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [fileError, setFileError] = useState<string | null>(null)
  const [table, setTable] = useState<CsvTable | null>(null)
  const [mapping, setMapping] = useState<ImportMapping>({})
  /** 生成 rows 时用的列对应：没有改动就不重新生成，返回上一步再回来时保留已修正的内容 */
  const [builtFrom, setBuiltFrom] = useState<ImportMapping | null>(null)
  const [rows, setRows] = useState<ImportRow[]>([])
  const [rejected, setRejected] = useState<Rejected>({})
  const [result, setResult] = useState<{ created: number; skipped: string[][] } | null>(null)

  /** 在表格里改过内容：重新生成 rows 或换文件都会丢掉这些修改，先询问 */
  const [edited, setEdited] = useState(false)

  useUnsavedChanges(step === 'review' || edited)
  const { confirmLeave } = useConfirmLeave()

  const sectionRef = useRef<HTMLElement>(null)
  const shownStep = useRef(step)
  const wasBusy = useRef(false)
  useEffect(() => {
    const changed = shownStep.current !== step
    // 检查或导入期间内容是 inert，焦点会丢到 body 上；没有通过时要还回来
    const lost = wasBusy.current && busy === null && document.activeElement === document.body
    shownStep.current = step
    wasBusy.current = busy !== null
    // 上一步的按钮已经消失，把焦点放到新内容上，读屏器会读出这一步的标题
    if (changed || lost) sectionRef.current?.focus()
  }, [step, busy])

  const latestFile = useRef<File | null>(null)
  async function chooseFile(next: File[]) {
    const file = next[0] ?? null
    latestFile.current = file
    setFiles(next)
    setFileError(null)
    setTable(null)
    if (!file) return
    const bytes = await file.arrayBuffer().catch(() => null)
    // 读取期间又换了文件
    if (latestFile.current !== file) return
    if (!bytes) return setFileError(t('importer.errors.read'))
    const text = decodeCsv(new Uint8Array(bytes))
    const parsed = text === null ? ({ ok: false, error: { code: 'binary' } } as const) : parseCsvTable(text, maxRows)
    if (!parsed.ok) return setFileError(describeFileError(parsed.error, maxRows, t))
    setTable(parsed.table)
    setMapping(autoMap(parsed.table.headers, fields))
    setBuiltFrom(null)
    setRejected({})
    setStep('map')
  }

  async function run<T>(kind: 'check' | 'import', action: () => Promise<T>): Promise<T | undefined> {
    dismissErrors()
    setBusy(kind)
    try {
      return await action()
    } catch (error) {
      toastError(t(errorMessageKey(error)))
    } finally {
      setBusy(null)
    }
  }

  function review() {
    if (builtFrom && fields.every(({ key }) => builtFrom[key] === mapping[key])) setStep('review')
    else if (edited) confirmLeave(() => void build())
    else void build()
  }

  async function build() {
    if (!table) return
    const next = buildRows(table, mapping, fields)
    const issues = findIssues(next, fields, { duplicates: findDuplicates(next, fields), rejected: {} })
    // 本地已经有问题的行先不发，改好后导入时服务端会再检查一次
    const records = next.filter((row) => !issues.has(row.id)).map((row) => toRecord(row, fields))
    const found = records.length ? await run('check', () => onCheck(records)) : []
    if (!found) return
    setRows(next)
    setRejected(addRejected({}, found, records))
    setBuiltFrom(mapping)
    setEdited(false)
    setStep('review')
  }

  async function submit(valid: ImportRow[], skipped: string[][]) {
    const records = valid.map((row) => toRecord(row, fields))
    const issues = await run('import', () => onImport(records))
    if (!issues) return
    if (issues.length) {
      setRejected((current) => addRejected(current, issues, records))
      toastError(t('importer.review.rejected', { count: new Set(issues.map((issue) => issue.index)).size }))
      return
    }
    setEdited(false)
    setResult({ created: records.length, skipped })
    setStep('done')
  }

  function restart() {
    latestFile.current = null
    setFiles([])
    setTable(null)
    setBuiltFrom(null)
    setRows([])
    setRejected({})
    setResult(null)
    setEdited(false)
    setStep('upload')
  }

  return (
    <div className="import-wizard">
      <Steps items={STEPS.map((item) => ({ title: t(`importer.steps.${item}`) }))} current={step === 'done' ? STEPS.length : STEPS.indexOf(step)} />
      <LoadingOverlay loading={busy !== null} label={t(busy === 'import' ? 'importer.importing' : 'importer.checking')}>
        <section ref={sectionRef} tabIndex={-1} aria-label={t(`importer.steps.${step}`)} className="import-wizard__section">
          {step === 'upload' ? (
            <UploadStep fields={fields} fileName={fileName} maxRows={maxRows} files={files} error={fileError} onChange={(next) => void chooseFile(next)} />
          ) : null}
          {step === 'map' && table ? (
            <MapStep table={table} fields={fields} mapping={mapping} onChange={setMapping} onBack={() => confirmLeave(restart)} onNext={review} />
          ) : null}
          {step === 'review' ? (
            <ReviewStep
              fields={fields}
              rows={rows}
              rejected={rejected}
              onChange={(next) => {
                setRows(next)
                setEdited(true)
              }}
              onBack={() => setStep('map')}
              onSubmit={(valid, skipped) => void submit(valid, skipped)}
            />
          ) : null}
          {step === 'done' && result ? (
            <Result
              status="success"
              compact
              title={t('importer.done.title', { count: result.created })}
              description={result.skipped.length ? t('importer.done.skipped', { count: result.skipped.length }) : undefined}
              actions={
                <>
                  {doneActions}
                  {result.skipped.length ? (
                    <Button variant="outline" onClick={() => downloadCsv(t('importer.done.skippedFile', { name: fileName }), [[...fields.map((field) => field.header), t('importer.done.reason')], ...result.skipped])}>
                      <DownloadIcon data-icon="inline-start" />
                      {t('importer.done.downloadSkipped')}
                    </Button>
                  ) : null}
                  <Button variant="outline" onClick={restart}>
                    {t('importer.done.again')}
                  </Button>
                </>
              }
            />
          ) : null}
        </section>
      </LoadingOverlay>
    </div>
  )
}

function UploadStep({
  fields,
  fileName,
  maxRows,
  files,
  error,
  onChange,
}: {
  fields: readonly ImportField[]
  fileName: string
  maxRows: number
  files: File[]
  error: string | null
  onChange: (files: File[]) => void
}) {
  const { t } = useI18n()
  const errorId = useId()
  return (
    <>
      <div className="import-wizard__intro">
        <p>{t('importer.upload.hint', { max: maxRows })}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => downloadCsv(t('importer.upload.templateFile', { name: fileName }), [fields.map((field) => field.header), fields.map((field) => field.example ?? '')])}
        >
          <DownloadIcon data-icon="inline-start" />
          {t('importer.upload.template')}
        </Button>
      </div>
      <FileUpload value={files} onChange={onChange} accept=".csv" multiple={false} maxSize={MAX_FILE_SIZE} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} />
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </>
  )
}

function MapStep({
  table,
  fields,
  mapping,
  onChange,
  onBack,
  onNext,
}: {
  table: CsvTable
  fields: readonly ImportField[]
  mapping: ImportMapping
  onChange: (mapping: ImportMapping) => void
  onBack: () => void
  onNext: () => void
}) {
  const { t, locale } = useI18n()
  const id = useId()
  const missing = unmappedRequired(fields, mapping)
  const comma = locale === 'zh-CN' ? '、' : ', '
  const columnName = (index: number) => table.headers[index] || t('importer.map.unnamed', { index: index + 1 })
  const used = new Set(Object.values(mapping))
  const unused = table.headers.map((_, index) => index).filter((index) => !used.has(index))
  const samples = (index: number) =>
    [...new Set(table.rows.map((row) => row.cells[index]).filter(Boolean))]
      .slice(0, 3)
      .join(comma)

  return (
    <>
      <p className="import-wizard__hint">{t('importer.map.hint', { count: table.rows.length })}</p>
      <div className="import-wizard__frame">
        <Table className="import-wizard__map">
          <TableHeader>
            <TableRow>
              <TableHead>{t('importer.map.field')}</TableHead>
              <TableHead>{t('importer.map.column')}</TableHead>
              <TableHead>{t('importer.map.sample')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((field) => {
              const index = mapping[field.key]
              const invalid = missing.includes(field)
              const fallback = field.options?.find((option) => option.value === field.defaultValue)?.label ?? field.defaultValue
              return (
                <TableRow key={field.key}>
                  <TableCell>
                    <Label htmlFor={`${id}-${field.key}`}>
                      {field.header}
                      {field.required && !field.defaultValue ? <span className="import-wizard__required">{t('common.required')}</span> : null}
                    </Label>
                  </TableCell>
                  <TableCell>
                    <NativeSelect
                      id={`${id}-${field.key}`}
                      className="import-wizard__select"
                      value={index ?? ''}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? `${id}-missing` : undefined}
                      onChange={(event) => {
                        const next = event.target.value === '' ? null : Number(event.target.value)
                        // 一列只能对应一个字段：选了别处已用的列，就从别处移走
                        const cleared = Object.fromEntries(Object.entries(mapping).map(([key, value]) => [key, next !== null && value === next ? null : value]))
                        onChange({ ...cleared, [field.key]: next })
                      }}
                    >
                      <NativeSelectOption value="">{t('importer.map.none')}</NativeSelectOption>
                      {table.headers.map((_, column) => (
                        <NativeSelectOption key={column} value={column}>
                          {columnName(column)}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </TableCell>
                  <TableCell className="import-wizard__sample">
                    {index == null ? (fallback ? t('importer.map.fallback', { value: fallback }) : '—') : samples(index) || '—'}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      {unused.length ? <p className="import-wizard__hint">{t('importer.map.unused', { columns: unused.map(columnName).join(comma) })}</p> : null}
      {missing.length ? <FieldError id={`${id}-missing`}>{t('importer.map.missing', { fields: missing.map((field) => field.header).join(comma) })}</FieldError> : null}
      <div className="import-wizard__footer">
        <Button variant="outline" onClick={onBack}>
          {t('importer.map.back')}
        </Button>
        <Button disabled={missing.length > 0} onClick={onNext}>
          {t('common.next')}
        </Button>
      </div>
    </>
  )
}

type View = 'issues' | 'all'

function ReviewStep({
  fields,
  rows,
  rejected,
  onChange,
  onBack,
  onSubmit,
}: {
  fields: readonly ImportField[]
  rows: ImportRow[]
  rejected: Rejected
  onChange: (rows: ImportRow[]) => void
  onBack: () => void
  onSubmit: (valid: ImportRow[], skipped: string[][]) => void
}) {
  const { t, locale } = useI18n()
  const skipId = useId()
  const [skip, setSkip] = useState(false)

  // 重复情况没有变化时保持 columns 引用不变，修改一格只重画那一行
  const duplicateKey = useMemo(() => JSON.stringify(findDuplicates(rows, fields)), [rows, fields])
  const context = useMemo(() => ({ duplicates: JSON.parse(duplicateKey) as Duplicates, rejected }), [duplicateKey, rejected])
  const issues = useMemo(() => findIssues(rows, fields, context), [rows, fields, context])
  const columns = useMemo<EditableColumn<ImportRow>[]>(
    () => [
      { key: 'line', header: t('importer.review.line'), type: 'computed', numeric: true, width: 88, value: (row) => String(row.line) },
      ...fields.map((field): EditableColumn<ImportRow> => {
        const common = {
          key: field.key,
          header: field.header,
          width: field.width,
          required: field.required,
          validate: (_value: unknown, row: ImportRow) => {
            const issue = cellIssue(field, row, context)
            return issue ? describeIssue(issue, t) : undefined
          },
        }
        return field.type === 'select' ? { ...common, type: 'select', options: field.options ?? [] } : { ...common, type: 'text' }
      }),
    ],
    [fields, context, t],
  )

  // 「有问题的行」在切换时确定：改好的行不会从眼前消失，可以继续核对
  const pick = (view: View, page = 0) => {
    const ids = view === 'all' ? rows.map((row) => row.id) : rows.filter((row) => issues.has(row.id)).map((row) => row.id)
    return { view, page, ids, ...slice(ids, page) }
  }
  const slice = (ids: string[], page: number) => {
    const visible = new Set(ids.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE))
    return { shown: rows.filter((row) => visible.has(row.id)) }
  }
  const [state, setState] = useState(() => pick(issues.size ? 'issues' : 'all'))
  // 服务端又发现了新问题：重新列出有问题的行
  const [seenRejected, setSeenRejected] = useState(rejected)
  if (seenRejected !== rejected) {
    setSeenRejected(rejected)
    setState(pick('issues'))
  }

  const pages = Math.max(Math.ceil(state.ids.length / PAGE_SIZE), 1)
  const goTo = (page: number) => setState({ ...state, page, ...slice(state.ids, page) })
  const validCount = rows.length - issues.size
  const canSubmit = validCount > 0 && (issues.size === 0 || skip)

  return (
    <>
      <div className="import-wizard__summary">
        <p role="status">
          {issues.size ? t('importer.review.summary', { total: rows.length, invalid: issues.size }) : t('importer.review.clean', { total: rows.length })}
        </p>
        <Segmented<View>
          aria-label={t('importer.review.view')}
          value={state.view}
          onChange={(view) => setState(pick(view))}
          options={[
            { value: 'issues', label: t('importer.review.issues') },
            { value: 'all', label: t('importer.review.all') },
          ]}
        />
      </div>
      {state.ids.length ? (
        <EditableTable
          key={`${state.view}-${state.page}-${state.ids.length}-${state.ids[0]}`}
          label={t('importer.steps.review')}
          rows={state.shown}
          columns={columns}
          checkRequired
          onChange={(next) => {
            onChange(mergeRows(rows, state.shown, next))
            // 原样存回，撤销依赖引用相等
            setState({ ...state, shown: next })
          }}
        />
      ) : (
        <p className="import-wizard__empty">{t('importer.review.noIssues')}</p>
      )}
      {pages > 1 ? (
        <div className="import-wizard__pager">
          <Button variant="outline" size="icon-sm" focusableWhenDisabled disabled={state.page === 0} aria-label={t('table.prev')} onClick={() => goTo(state.page - 1)}>
            <ChevronLeftIcon />
          </Button>
          <span>{t('table.pageOf', { page: state.page + 1, total: pages })}</span>
          <Button variant="outline" size="icon-sm" focusableWhenDisabled disabled={state.page === pages - 1} aria-label={t('table.next')} onClick={() => goTo(state.page + 1)}>
            <ChevronRightIcon />
          </Button>
        </div>
      ) : null}
      {issues.size > 0 && validCount > 0 ? (
        <div className="import-wizard__skip">
          <Checkbox id={skipId} checked={skip} onCheckedChange={(checked) => setSkip(checked)} />
          <Label htmlFor={skipId}>{t('importer.review.skip', { count: issues.size })}</Label>
        </div>
      ) : null}
      <div className="import-wizard__footer">
        <Button variant="outline" onClick={onBack}>
          {t('common.previous')}
        </Button>
        <Button
          disabled={!canSubmit}
          onClick={() => {
            const separator = locale === 'zh-CN' ? '；' : '; '
            const skipped = rows.flatMap((row) => {
              const found = issues.get(row.id)
              if (!found) return []
              const reason = found.map(({ field, issue }) => `${field.header}: ${describeIssue(issue, t)}`).join(separator)
              return [[...fields.map((field) => String(row[field.key] ?? '')), reason]]
            })
            onSubmit(rows.filter((row) => !issues.has(row.id)), skipped)
          }}
        >
          {t('importer.review.submit', { count: validCount })}
        </Button>
      </div>
    </>
  )
}
