'use client'

import { useId, useRef, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Textarea } from '@/components/ui/textarea'
import { getInitials } from '@/lib/format'
import type { FormControlProps } from '@/lib/inputs/control'
import {
  applyTextChange,
  findMentionTrigger,
  insertMention,
  mentionSegments,
  searchPeople,
  type MentionPerson,
  type MentionValue,
} from '@/lib/inputs/mention'

/**
 * 提及输入：输入 @ 弹出人员列表，↑↓ 选择，Enter / Tab 插入，Esc 关闭。
 *  - 值是「文本 + 带 id 的区间」，通知与权限判断用 id，不要解析文本（重名会指错人）
 *  - 焦点始终留在文本框里，列表通过 aria-activedescendant 关联，符合 combobox 约定
 *  - 中文输入法组合期间不拦截 Enter / 方向键，否则选字会被当成选人
 */
export function MentionInput({
  value,
  onChange,
  people,
  label,
  placeholder,
  id,
  rows = 3,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  value: MentionValue
  onChange: (value: MentionValue) => void
  people: MentionPerson[]
  label: string
  placeholder?: string
  id?: string
  rows?: number
} & FormControlProps) {
  const { t } = useI18n()
  const listId = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  const [trigger, setTrigger] = useState<{ start: number; query: string } | null>(null)
  const [active, setActive] = useState(0)

  const options = trigger ? searchPeople(people, trigger.query) : []
  // 聚焦时被禁用的文本框不会触发 blur，人员列表要在这里收起
  if (disabled && trigger) setTrigger(null)
  const open = trigger !== null && !disabled
  const activeIndex = Math.min(active, Math.max(0, options.length - 1))
  const optionId = (index: number) => `${listId}-${index}`

  const refresh = (next: MentionValue, caret: number) => {
    const found = findMentionTrigger(next, caret)
    if (found?.start !== trigger?.start || found?.query !== trigger?.query) {
      setTrigger(found)
      setActive(0)
    }
  }

  const pick = (person: MentionPerson) => {
    const element = field.current
    if (!element || !trigger) return
    const result = insertMention(value, trigger.start, trigger.start + 1 + trigger.query.length, person)
    onChange(result.value)
    setTrigger(null)
    // 等受控值写回 DOM 后再放光标，否则会被重置到末尾
    requestAnimationFrame(() => {
      element.focus()
      element.setSelectionRange(result.caret, result.caret)
    })
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open || event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape') {
      // 列表打开时 Esc 只关列表，不连带关掉外层的对话框 / 侧滑表单
      event.preventDefault()
      event.stopPropagation()
      setTrigger(null)
      return
    }
    if (!options.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      const person = options[activeIndex]
      if (person) pick(person)
    }
  }

  return (
    <div className="mention">
      <Textarea
        ref={field}
        id={id}
        rows={rows}
        value={value.text}
        placeholder={placeholder}
        role="combobox"
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-label={id ? undefined : label}
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && options.length ? optionId(activeIndex) : undefined}
        onChange={(event) => {
          const next = applyTextChange(value, event.target.value)
          onChange(next)
          refresh(next, event.target.selectionStart)
        }}
        // 用鼠标或方向键移动光标后，重新判断是否仍处于「@关键字」中
        onSelect={(event) => {
          const { selectionStart, selectionEnd } = event.currentTarget
          if (open && selectionStart === selectionEnd) refresh(value, selectionStart)
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setTrigger(null)}
      />
      {open ? (
        <ul id={listId} role="listbox" aria-label={t('kit.mention.list')} className="mention__list">
          {options.map((person, index) => (
            <li
              key={person.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              className="mention__option"
              data-active={index === activeIndex || undefined}
              // mousedown 时阻止失焦，否则列表先被 onBlur 关掉，点击就落空了
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActive(index)}
              onClick={() => pick(person)}
            >
              <Avatar size="sm">
                <AvatarFallback>{getInitials(person.name)}</AvatarFallback>
              </Avatar>
              <span className="mention__name">{person.name}</span>
              {person.description ? <span className="mention__desc">{person.description}</span> : null}
            </li>
          ))}
          {options.length ? null : (
            <li role="option" aria-selected={false} aria-disabled="true" className="mention__empty">
              {t('common.noResults')}
            </li>
          )}
        </ul>
      ) : null}
    </div>
  )
}

/** 只读渲染：提及高亮，其余按纯文本输出（保留换行） */
export function MentionText({ value }: { value: MentionValue }) {
  return (
    <p className="mention-text">
      {mentionSegments(value).map((segment, index) =>
        segment.mention ? (
          <span key={index} className="mention-text__token" data-user-id={segment.mention.id}>
            {segment.text}
          </span>
        ) : (
          segment.text
        ),
      )}
    </p>
  )
}
