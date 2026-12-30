'use client'

import { XIcon } from 'lucide-react'
import { useId, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Badge } from '@/components/ui/badge'
import { joinIds, type FormControlProps } from '@/lib/inputs/control'
import { hasTagSeparator, mergeTags } from '@/lib/inputs/tags'

/**
 * 标签输入：回车或逗号（中英文均可）确认，粘贴多个时按逗号、换行、制表符自动拆开。
 * 超出 max 的内容留在输入框里并给出提示，不会悄悄丢弃。
 */
export function TagInput({
  value,
  onChange,
  placeholder,
  id,
  max = 10,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
  id?: string
  max?: number
} & FormControlProps) {
  const { t } = useI18n()
  const errorId = useId()
  const [draft, setDraft] = useState('')
  const [overflow, setOverflow] = useState(false)
  // 移除标签腾出位置后提示自动消失
  const full = overflow && value.length >= max

  function add(text: string) {
    const { tags, rest } = mergeTags(value, text, max)
    if (tags.length > value.length) onChange(tags)
    setDraft(rest.join(', '))
    setOverflow(rest.length > 0)
  }

  return (
    <div className="tag-input">
      <div className="tag-input__control" data-disabled={disabled || undefined}>
        {value.map((tag) => (
          <Badge key={tag} variant="secondary" className="tag-input__tag">
            {tag}
            <button
              type="button"
              className="tag-input__remove"
              disabled={disabled}
              aria-label={`${t('common.delete')} ${tag}`}
              onClick={() => onChange(value.filter((item) => item !== tag))}
            >
              <XIcon />
            </button>
          </Badge>
        ))}
        <input
          id={id}
          className="tag-input__field"
          value={draft}
          placeholder={value.length ? undefined : (placeholder ?? t('showcase.demo.tagPlaceholder'))}
          disabled={disabled}
          aria-invalid={invalid || full || undefined}
          aria-describedby={joinIds(describedBy, full && errorId)}
          onChange={(event) => {
            const text = event.target.value
            const composing = (event.nativeEvent as InputEvent).isComposing
            // 已满时不自动拆分，否则留在框里的内容带着逗号，每次修改都会被重新整理、光标跳走
            if (!composing && value.length < max && hasTagSeparator(text)) return add(text)
            setDraft(text)
            if (!text.trim()) setOverflow(false)
          }}
          // 单行输入框会直接删掉换行符，从表格复制的一列会粘成一个词，所以要在粘贴时自己拆
          onPaste={(event) => {
            const text = event.clipboardData.getData('text/plain')
            if (!hasTagSeparator(text)) return
            event.preventDefault()
            const { selectionStart, selectionEnd } = event.currentTarget
            add(draft.slice(0, selectionStart ?? draft.length) + text + draft.slice(selectionEnd ?? draft.length))
          }}
          onBlur={() => add(draft)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault()
              add(draft)
            } else if (event.key === 'Backspace' && !draft && value.length) {
              onChange(value.slice(0, -1))
            }
          }}
        />
      </div>
      {full ? (
        <p id={errorId} role="alert" className="tag-input__error">
          {t('showcase.demo.tagLimit', { max })}
        </p>
      ) : null}
    </div>
  )
}
