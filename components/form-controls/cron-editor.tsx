'use client'

import { useId, useState } from 'react'

import { useNow } from '@/components/datetime/live-clock'
import { TimePicker } from '@/components/datetime/time-picker'
import { useI18n } from '@/components/providers/preferences-provider'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { buildCron, MINUTE_INTERVALS, nextRuns, parseCron, readPreset, type CronMode, type CronPreset } from '@/lib/cron/cron'
import { joinIds, type FormControlProps } from '@/lib/inputs/control'

const MODES: CronMode[] = ['minutes', 'hourly', 'daily', 'weekly', 'monthly', 'custom']
/** 按「周一在前」展示，值仍是 cron 的 0 = 周日 */
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const RUN_COUNT = 5
const pad = (value: number) => String(value).padStart(2, '0')

/**
 * Cron 表达式编辑器：常用周期可视化配置，复杂规则直接写表达式，两边双向同步。
 * 始终显示接下来的执行时间：表达式写对不等于写的是想要的规则，看到具体时刻才能确认。
 * 预览按浏览器时区计算；调度器若运行在 UTC，要在提交时带上时区。
 */
export function CronEditor({
  value,
  onChange,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: string
  onChange: (expression: string) => void
  id?: string
} & FormControlProps) {
  const { t, locale } = useI18n()
  const baseId = useId()
  const inputId = id ?? `${baseId}-input`
  const preset = readPreset(value)
  // 仅记录「用户主动选了自定义」：表达式恰好能识别为常用周期时，也不强行切回可视化模式
  const [forceCustom, setForceCustom] = useState(false)
  const mode: CronMode = forceCustom || !preset ? 'custom' : preset.mode

  const result = parseCron(value)
  const now = useNow(60_000)
  const runs = result.ok && now !== null ? nextRuns(result.schedule, new Date(now), RUN_COUNT) : []
  const error = result.ok
    ? null
    : t(`kit.cron.errors.${result.error.code}`, { field: result.error.field ? t(`kit.cron.fields.${result.error.field}`) : '' })

  const update = (next: CronPreset) => onChange(buildCron(next))
  const changeMode = (next: CronMode) => {
    setForceCustom(next === 'custom')
    if (next === 'custom') return
    // 切换周期时沿用已选的时刻，不必重新填写
    const hour = preset && 'hour' in preset ? preset.hour : 9
    const minute = preset && 'minute' in preset ? preset.minute : 0
    if (next === 'minutes') update({ mode: next, every: 5 })
    else if (next === 'hourly') update({ mode: next, minute })
    else if (next === 'daily') update({ mode: next, hour, minute })
    else if (next === 'weekly') update({ mode: next, days: [1], hour, minute })
    else update({ mode: next, day: 1, hour, minute })
  }

  const weekday = (day: number) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2026, 0, 4 + day))
  // 分开格式化再拼接：中文环境合在一起会输出「2026/12/25周五」，日期与星期之间没有间隔
  const runFormats = [
    new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit' }),
    new Intl.DateTimeFormat(locale, { weekday: 'short' }),
    new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  ]
  const active = mode === 'custom' ? null : preset

  return (
    <div className="cron">
      <div className="cron__row">
        <Label htmlFor={`${baseId}-mode`}>{t('kit.cron.mode')}</Label>
        <NativeSelect id={`${baseId}-mode`} disabled={disabled} value={mode} onChange={(event) => changeMode(event.target.value as CronMode)}>
          {MODES.map((item) => (
            <NativeSelectOption key={item} value={item}>
              {t(`kit.cron.modes.${item}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>

        {active?.mode === 'minutes' ? (
          <NativeSelect disabled={disabled} aria-label={t('kit.cron.every')} value={active.every} onChange={(event) => update({ mode: 'minutes', every: Number(event.target.value) })}>
            {MINUTE_INTERVALS.map((every) => (
              <NativeSelectOption key={every} value={every}>
                {t('kit.cron.everyMinutes', { count: every })}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : null}

        {active?.mode === 'hourly' ? (
          <NativeSelect disabled={disabled} aria-label={t('kit.cron.fields.minute')} value={active.minute} onChange={(event) => update({ mode: 'hourly', minute: Number(event.target.value) })}>
            {Array.from({ length: 60 }, (_, minute) => (
              <NativeSelectOption key={minute} value={minute}>
                {t('kit.cron.atMinute', { minute: pad(minute) })}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : null}

        {active?.mode === 'monthly' ? (
          <NativeSelect disabled={disabled} aria-label={t('kit.cron.fields.dayOfMonth')} value={active.day} onChange={(event) => update({ ...active, day: Number(event.target.value) })}>
            {Array.from({ length: 31 }, (_, index) => (
              <NativeSelectOption key={index} value={index + 1}>
                {t('kit.cron.onDay', { day: index + 1 })}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : null}

        {active && 'hour' in active ? (
          <>
            <Label htmlFor={`${baseId}-time`} className="sr-only">
              {t('kit.cron.time')}
            </Label>
            <TimePicker
              id={`${baseId}-time`}
              minuteStep={1}
              disabled={disabled}
              value={`${pad(active.hour)}:${pad(active.minute)}`}
              onChange={(time) => {
                const [hour = 0, minute = 0] = time.split(':').map(Number)
                update({ ...active, hour, minute })
              }}
            />
          </>
        ) : null}
      </div>

      {active?.mode === 'weekly' ? (
        <ToggleGroup
          multiple
          variant="outline"
          size="sm"
          disabled={disabled}
          className="cron__days"
          aria-label={t('kit.cron.fields.dayOfWeek')}
          value={active.days.map(String)}
          // 至少保留一天：全部取消会生成缺少「周」段的非法表达式
          onValueChange={(days) => days.length && update({ ...active, days: days.map(Number) })}
        >
          {WEEK.map((day) => (
            <ToggleGroupItem key={day} value={String(day)}>
              {weekday(day)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : null}
      {active?.mode === 'monthly' && active.day > 28 ? <p className="cron__hint">{t('kit.cron.shortMonth', { day: active.day })}</p> : null}

      <div className="cron__field">
        <Label htmlFor={inputId}>{t('kit.cron.expression')}</Label>
        <Input
          id={inputId}
          value={value}
          spellCheck={false}
          autoComplete="off"
          className="cron__input"
          disabled={disabled}
          aria-invalid={invalid || !result.ok || undefined}
          aria-describedby={joinIds(describedBy, `${baseId}-hint`)}
          onChange={(event) => onChange(event.target.value)}
        />
        {error ? (
          <p id={`${baseId}-hint`} role="alert" className="cron__error">
            {error}
          </p>
        ) : (
          <p id={`${baseId}-hint`} className="cron__hint">
            {t('kit.cron.syntaxHint')}
          </p>
        )}
      </div>

      {result.ok ? (
        <section className="cron__runs" aria-label={t('kit.cron.next')}>
          <h3 className="cron__runs-title">{t('kit.cron.next')}</h3>
          {now !== null && !runs.length ? <p className="cron__error">{t('kit.cron.never')}</p> : null}
          <ol className="cron__runs-list tabular">
            {runs.map((run) => (
              <li key={run.getTime()}>
                <time dateTime={run.toISOString()}>{runFormats.map((format) => format.format(run)).join(' ')}</time>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  )
}
