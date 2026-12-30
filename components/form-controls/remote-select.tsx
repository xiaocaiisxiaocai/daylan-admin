'use client'

import { Combobox as ComboboxPrimitive } from '@base-ui/react'
import { XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@/components/ui/combobox'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { useControlOpen } from '@/hooks/use-control-open'
import { useRemoteOptions } from '@/hooks/use-remote-options'
import { errorMessageKey } from '@/lib/error-message'
import type { FormControlProps } from '@/lib/inputs/control'
import type { LoadRemoteOptions, RemoteOption } from '@/lib/inputs/remote'

type RemoteSelectBaseProps = {
  /** 缓存标识；附加筛选条件变化时也要跟着变，如 `users:${department}` */
  source: string
  load: LoadRemoteOptions
  placeholder?: string
  id?: string
} & FormControlProps

type Remote = ReturnType<typeof useRemoteOptions>
type ChangeDetails = ComboboxPrimitive.Root.ChangeEventDetails

const isSameOption = (a: RemoteOption, b: RemoteOption) => a.value === b.value

/** 单选、多选共用的弹层开关与搜索状态 */
function useRemoteCombobox({ source, load, disabled }: Pick<RemoteSelectBaseProps, 'source' | 'load' | 'disabled'>) {
  const [open, setOpen] = useControlOpen(Boolean(disabled))
  const [query, setQuery] = useState('')
  const remote = useRemoteOptions({ source, load, query, enabled: open })

  /**
   * 弹层关闭时按 Esc，Base UI 会清空已选的值。
   * 用户多半是想关掉外层的侧滑表单，不能让他先丢掉选好的内容：取消清空，并让按键继续传给外层。
   */
  const keepOnEscape = (details: ChangeDetails) => {
    if (details.reason !== 'escape-key') return false
    details.cancel()
    details.allowPropagation()
    return true
  }

  return {
    remote,
    keepOnEscape,
    rootProps: {
      items: remote.items,
      // 服务端已经筛选过，本地不再过滤
      filter: null,
      isItemEqualToValue: isSameOption,
      autoHighlight: true,
      disabled,
      open,
      onOpenChange: setOpen,
      onInputValueChange: (value: string, details: ChangeDetails) => {
        // 只有亲手输入的才是关键字；选中后回填的名称、关闭后还原的文字都不是
        if (!keepOnEscape(details)) setQuery(details.reason === 'input-change' ? value : '')
      },
    },
    onInputKeyDown: (event: React.KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler?: () => void }) => {
      if (event.key !== 'Enter' || !open || event.nativeEvent.isComposing || remote.status === 'ready') return
      // 还没有可选的结果：回车不能提交所在的表单；加载失败时用来重试
      event.preventDefault()
      event.preventBaseUIHandler?.()
      if (remote.status === 'error') remote.retry()
    },
  }
}

/** 进入可视范围时加载下一页；键盘移动高亮项会带动滚动，因此同样有效 */
function LoadMoreSentinel({ onReach }: { onReach: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef(onReach)
  useEffect(() => {
    latest.current = onReach
  })
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) latest.current()
      },
      { root: node.closest('[data-slot="combobox-list"]'), rootMargin: '64px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return <div ref={ref} aria-hidden="true" className="remote-select__sentinel" />
}

function OptionContent({ option }: { option: RemoteOption }) {
  return (
    <>
      <span className="remote-select__label">{option.label}</span>
      {option.description ? <span className="remote-select__description">{option.description}</span> : null}
    </>
  )
}

function RemoteOptionsPopup({ remote, anchor }: { remote: Remote; anchor: React.RefObject<HTMLDivElement | null> }) {
  const { t } = useI18n()
  const { status, items, placeholders, error, hasMore, loadingMore } = remote
  const loading = status === 'loading'

  return (
    <ComboboxContent anchor={anchor} aria-busy={loading || loadingMore}>
      <ComboboxList>
        <ComboboxCollection>
          {(item: RemoteOption) => (
            <ComboboxItem key={item.value} value={item}>
              <OptionContent option={item} />
            </ComboboxItem>
          )}
        </ComboboxCollection>
        {hasMore && !loadingMore && !error ? <LoadMoreSentinel key={items.length} onReach={remote.loadMore} /> : null}
      </ComboboxList>
      {placeholders.length ? (
        <div aria-hidden="true" className="remote-select__placeholders">
          {placeholders.map((item) => (
            <div key={item.value} className="remote-select__placeholder">
              <OptionContent option={item} />
            </div>
          ))}
        </div>
      ) : null}
      <div className="remote-select__footer">
        <ComboboxPrimitive.Status className="remote-select__status" data-error={error ? true : undefined}>
          {loading || loadingMore ? <Spinner aria-hidden="true" role="presentation" /> : null}
          {error
            ? t(errorMessageKey(error))
            : loading
              ? t('extras.remote.searching')
              : status === 'empty'
                ? t('common.noResults')
                : loadingMore
                  ? t('extras.remote.loadingMore')
                  : t(hasMore ? 'extras.remote.partial' : 'extras.remote.total', { count: items.length })}
        </ComboboxPrimitive.Status>
        {error ? (
          <Button type="button" variant="outline" size="xs" onClick={remote.retry}>
            {t('common.retry')}
          </Button>
        ) : null}
      </div>
    </ComboboxContent>
  )
}

/**
 * 远程搜索单选：输入关键字向服务端查询，适合客户、用户、商品这类无法一次取回的数据。
 * value 是完整的选项而不只是 id：编辑已有数据时，选中项往往不在第一页里，只有 id 就显示不出名称。
 */
export function RemoteSelect({
  value,
  onChange,
  source,
  load,
  placeholder,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: { value: RemoteOption | null; onChange: (value: RemoteOption | null) => void } & RemoteSelectBaseProps) {
  const { t } = useI18n()
  const anchor = useRef<HTMLDivElement>(null)
  const { remote, rootProps, keepOnEscape, onInputKeyDown } = useRemoteCombobox({ source, load, disabled })

  return (
    <Combobox<RemoteOption>
      {...rootProps}
      value={value}
      onValueChange={(next, details) => {
        if (!keepOnEscape(details)) onChange(next)
      }}
    >
      <InputGroup ref={anchor} className="remote-select">
        <ComboboxPrimitive.Input
          id={id}
          render={<InputGroupInput disabled={disabled} />}
          placeholder={placeholder ?? t('extras.remote.placeholder')}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onKeyDown={onInputKeyDown}
        />
        <InputGroupAddon align="inline-end">
          {value ? (
            <ComboboxPrimitive.Clear render={<InputGroupButton variant="ghost" size="icon-xs" />} disabled={disabled} aria-label={t('common.clear')}>
              <XIcon />
            </ComboboxPrimitive.Clear>
          ) : null}
          <InputGroupButton size="icon-xs" variant="ghost" render={<ComboboxTrigger />} disabled={disabled} aria-label={t('extras.remote.toggle')} />
        </InputGroupAddon>
      </InputGroup>
      <RemoteOptionsPopup remote={remote} anchor={anchor} />
    </Combobox>
  )
}

/** 远程搜索多选：已选项显示为标签，换关键字搜索不会丢失之前选中的内容 */
export function RemoteMultiSelect({
  value,
  onChange,
  source,
  load,
  placeholder,
  id,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: { value: RemoteOption[]; onChange: (value: RemoteOption[]) => void } & RemoteSelectBaseProps) {
  const { t } = useI18n()
  const anchor = useRef<HTMLDivElement>(null)
  const { remote, rootProps, keepOnEscape, onInputKeyDown } = useRemoteCombobox({ source, load, disabled })

  return (
    <Combobox<RemoteOption, true>
      {...rootProps}
      multiple
      value={value}
      onValueChange={(next, details) => {
        if (!keepOnEscape(details)) onChange(next)
      }}
    >
      <ComboboxChips ref={anchor} className="remote-select remote-select--multiple" data-disabled={disabled || undefined}>
        {value.map((item) => (
          <ComboboxChip key={item.value} showRemove={false} className="remote-select__chip">
            <span className="remote-select__chip-label">{item.label}</span>
            <ComboboxPrimitive.ChipRemove render={<Button variant="ghost" size="icon-xs" />} disabled={disabled} aria-label={t('extras.remote.remove', { name: item.label })}>
              <XIcon />
            </ComboboxPrimitive.ChipRemove>
          </ComboboxChip>
        ))}
        <ComboboxChipsInput
          id={id}
          disabled={disabled}
          placeholder={value.length ? undefined : (placeholder ?? t('extras.remote.placeholder'))}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onKeyDown={onInputKeyDown}
        />
      </ComboboxChips>
      <RemoteOptionsPopup remote={remote} anchor={anchor} />
    </Combobox>
  )
}
