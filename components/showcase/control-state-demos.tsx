'use client'

import { useId, useState } from 'react'
import type { DateRange } from 'react-day-picker'

import { Cascader } from '@/components/advanced/cascader'
import { ColorPicker } from '@/components/advanced/color-picker'
import { NumberInput } from '@/components/advanced/number-input'
import { Rating } from '@/components/advanced/rating'
import { Transfer } from '@/components/advanced/transfer'
import { DatePicker, DateRangePicker } from '@/components/common/date-picker'
import { FileUpload } from '@/components/common/file-upload'
import { UploadQueue } from '@/components/common/upload-queue'
import { PasswordInput } from '@/components/common/password-input'
import { TagInput } from '@/components/common/tag-input'
import { DateTimePicker } from '@/components/datetime/date-time-picker'
import { MonthPicker, YearPicker } from '@/components/datetime/month-year-picker'
import { TimePicker } from '@/components/datetime/time-picker'
import { TimeRangePicker, type TimeRangeValue } from '@/components/datetime/time-range-picker'
import { MarkdownEditor, RichTextEditor } from '@/components/editors'
import { CountedTextarea } from '@/components/form-controls/counted-textarea'
import { CronEditor } from '@/components/form-controls/cron-editor'
import { CurrencyInput } from '@/components/form-controls/currency-input'
import { MentionInput } from '@/components/form-controls/mention-input'
import { OptionCards } from '@/components/form-controls/option-cards'
import { PhoneInput } from '@/components/form-controls/phone-input'
import { RangeSlider } from '@/components/form-controls/range-slider'
import { RemoteMultiSelect, RemoteSelect } from '@/components/form-controls/remote-select'
import { Segmented } from '@/components/form-controls/segmented'
import { TreeSelect } from '@/components/form-controls/tree-select'
import { SignaturePad } from '@/components/media/signature-pad'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel, FieldTitle } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useFocusInvalid } from '@/hooks/use-focus-invalid'
import { useUploadQueue } from '@/hooks/use-upload-queue'
import type { FormControlProps } from '@/lib/inputs/control'
import { emptyMention } from '@/lib/inputs/mention'
import type { LoadRemoteOptions, RemoteOption } from '@/lib/inputs/remote'

import { DemoBlock } from './demo-block'
import { MountWhenVisible } from './mount-when-visible'

const OPTIONS = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
] as const
const TREE = [{ id: 'root', label: 'Root', children: [{ id: 'leaf', label: 'Leaf' }] }]
const REGIONS = [{ value: 'x', label: 'X', children: [{ value: 'x1', label: 'X1' }] }]
const loadLetters: LoadRemoteOptions = async () => ({ items: [...OPTIONS], hasMore: false })
const discardFile = async () => null
const MEMBERS = ['A', 'B', 'C'].map((label) => ({ value: label, label }))

/** 一组输入组件共用两个开关，直观对比「整体禁用」与「外部报错」；字段名用组件名，方便对照查找 */
export function ControlStateDemos() {
  const { t } = useI18n()
  const id = useId()
  const [disabled, setDisabled] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const { formRef, focusInvalid } = useFocusInvalid()
  const uploads = useUploadQueue(discardFile)

  const [segment, setSegment] = useState<'a' | 'b'>('a')
  const [card, setCard] = useState<'a' | 'b'>('a')
  const [rating, setRating] = useState(3)
  const [range, setRange] = useState<[number, number]>([20, 60])
  const [password, setPassword] = useState('')
  const [count, setCount] = useState(1)
  const [amount, setAmount] = useState<number | null>(1200)
  const [phone, setPhone] = useState('13800138000')
  const [country, setCountry] = useState<React.ComponentProps<typeof PhoneInput>['countryId']>('CN')
  const [tags, setTags] = useState(['A', 'B'])
  const [note, setNote] = useState('')
  const [mention, setMention] = useState(emptyMention)
  const [node, setNode] = useState<string | null>('leaf')
  const [remote, setRemote] = useState<RemoteOption | null>(OPTIONS[0])
  const [remotes, setRemotes] = useState<RemoteOption[]>([...OPTIONS])
  const [region, setRegion] = useState(['x', 'x1'])
  const [color, setColor] = useState('#1f5c99')
  const [date, setDate] = useState<Date>()
  const [dates, setDates] = useState<DateRange>()
  const [moment, setMoment] = useState<Date>()
  const [time, setTime] = useState<string | null>('09:00')
  const [period, setPeriod] = useState<TimeRangeValue>({ start: '09:00', end: '18:00' })
  const [month, setMonth] = useState<Date>()
  const [year, setYear] = useState<number>()
  const [cron, setCron] = useState('30 9 * * 1-5')
  const [files, setFiles] = useState<File[]>([])
  const [members, setMembers] = useState(['B'])
  const [markdown, setMarkdown] = useState('**Markdown**')

  /** group 为真时组件自带名称（单选组、滑块等），标题不用 label 关联 */
  const field = (name: string, render: (props: FormControlProps & { id: string }) => React.ReactNode, { group = false, wide = false } = {}) => {
    const controlId = `${id}-${name}`
    const errorId = `${controlId}-error`
    return (
      <Field key={name} data-control={name} data-invalid={invalid || undefined} data-disabled={disabled || undefined} className={wide ? 'control-states__wide' : undefined}>
        {group ? <FieldTitle>{name}</FieldTitle> : <FieldLabel htmlFor={controlId}>{name}</FieldLabel>}
        {render({ id: controlId, disabled, 'aria-invalid': invalid, 'aria-describedby': invalid ? errorId : undefined })}
        {invalid ? <FieldError id={errorId}>{t('showcase.states.error')}</FieldError> : null}
      </Field>
    )
  }
  const group = { group: true }
  const wide = { group: true, wide: true }

  return (
    <DemoBlock title="FormControlProps" layout="full" wide code="<TreeSelect disabled={pending} aria-invalid={!!error} aria-describedby={errorId} />">
      <form
        ref={formRef}
        noValidate
        className="control-states"
        onSubmit={(event) => {
          event.preventDefault()
          setInvalid(true)
          focusInvalid()
        }}
      >
        <div className="control-states__toolbar">
          <div className="control-states__switch">
            <Switch id={`${id}-disabled`} checked={disabled} onCheckedChange={setDisabled} />
            <Label htmlFor={`${id}-disabled`}>{t('showcase.states.disabled')}</Label>
          </div>
          <div className="control-states__switch">
            <Switch id={`${id}-invalid`} checked={invalid} onCheckedChange={setInvalid} />
            <Label htmlFor={`${id}-invalid`}>{t('showcase.states.invalid')}</Label>
          </div>
          <Button type="submit" variant="outline" size="sm" disabled={disabled}>
            {t('showcase.states.submit')}
          </Button>
        </div>
        <div className="control-states__grid">
          {field('Segmented', ({ id: _id, ...props }) => <Segmented aria-label="Segmented" options={[...OPTIONS]} value={segment} onChange={setSegment} {...props} />, group)}
          {field('Rating', ({ id: _id, ...props }) => <Rating label="Rating" value={rating} onChange={setRating} {...props} />, group)}
          {field('OptionCards', ({ id: _id, ...props }) => <OptionCards aria-label="OptionCards" options={OPTIONS.map(({ value, label }) => ({ value, title: label }))} value={card} onChange={setCard} {...props} />, wide)}
          {field('RangeSlider', ({ id: _id, ...props }) => <RangeSlider label="RangeSlider" value={range} onChange={setRange} {...props} />, group)}
          {field('ColorPicker', ({ id: _id, ...props }) => <ColorPicker label="ColorPicker" value={color} onChange={setColor} {...props} />, group)}
          {field('PasswordInput', (props) => <PasswordInput value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="off" {...props} />)}
          {field('NumberInput', (props) => <NumberInput value={count} onChange={setCount} min={1} max={9} {...props} />)}
          {field('CurrencyInput', (props) => <CurrencyInput value={amount} onChange={setAmount} {...props} />)}
          {field('PhoneInput', (props) => <PhoneInput value={phone} onChange={setPhone} countryId={country} onCountryChange={setCountry} {...props} />)}
          {field('TagInput', (props) => <TagInput value={tags} onChange={setTags} {...props} />)}
          {field('TreeSelect', (props) => <TreeSelect nodes={TREE} value={node} onChange={setNode} label="TreeSelect" placeholder="—" defaultExpanded={['root']} {...props} />)}
          {field('RemoteSelect', (props) => <RemoteSelect source="letters" load={loadLetters} value={remote} onChange={setRemote} {...props} />)}
          {field('RemoteMultiSelect', (props) => <RemoteMultiSelect source="letters" load={loadLetters} value={remotes} onChange={setRemotes} {...props} />)}
          {field('CountedTextarea', (props) => <CountedTextarea label="CountedTextarea" value={note} onChange={setNote} maxChars={60} {...props} />)}
          {field('MentionInput', (props) => <MentionInput label="MentionInput" value={mention} onChange={setMention} people={[{ id: 'a', name: 'A' }]} {...props} />)}
          {field('Cascader', (props) => <Cascader options={REGIONS} value={region} onChange={setRegion} {...props} />)}
          {field('DatePicker', (props) => <DatePicker value={date} onChange={setDate} {...props} />)}
          {field('DateRangePicker', (props) => <DateRangePicker value={dates} onChange={setDates} {...props} />)}
          {field('DateTimePicker', (props) => <DateTimePicker value={moment} onChange={setMoment} {...props} />)}
          {field('TimePicker', (props) => <TimePicker value={time} onChange={setTime} {...props} />)}
          {field('TimeRangePicker', (props) => <TimeRangePicker value={period} onChange={setPeriod} {...props} />)}
          {field('MonthPicker', (props) => <MonthPicker value={month} onChange={setMonth} {...props} />)}
          {field('YearPicker', (props) => <YearPicker value={year} onChange={setYear} {...props} />)}
          {field('CronEditor', (props) => <CronEditor value={cron} onChange={setCron} {...props} />, { wide: true })}
          {field('FileUpload', ({ id: _id, ...props }) => <FileUpload value={files} onChange={setFiles} {...props} />, wide)}
          {field('UploadQueue', ({ id: _id, ...props }) => <UploadQueue queue={uploads} {...props} />, wide)}
          {field('Transfer', ({ id: _id, ...props }) => <Transfer items={MEMBERS} value={members} onChange={setMembers} {...props} />, wide)}
          {field('SignaturePad', ({ id: _id, ...props }) => <SignaturePad label="SignaturePad" {...props} />, wide)}
          {field('MarkdownEditor', ({ id: _id, ...props }) => (
            <MountWhenVisible className="min-h-64">
              <MarkdownEditor label="MarkdownEditor" value={markdown} onChange={setMarkdown} {...props} />
            </MountWhenVisible>
          ), wide)}
          {field('RichTextEditor', ({ id: _id, ...props }) => (
            <MountWhenVisible className="min-h-64">
              <RichTextEditor label="RichTextEditor" initialContent="<p>Rich text</p>" {...props} />
            </MountWhenVisible>
          ), wide)}
        </div>
      </form>
    </DemoBlock>
  )
}
