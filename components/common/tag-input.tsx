'use client'

import { XIcon } from 'lucide-react'
import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Badge } from '@/components/ui/badge'

export function TagInput({
  value,
  onChange,
  placeholder,
  id,
  max = 10,
}: {
  value: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
  id?: string
  max?: number
}) {
  const { t } = useI18n()
  const [draft, setDraft] = useState('')

  function commit() {
    const tag = draft.trim()
    if (tag && !value.includes(tag) && value.length < max) onChange([...value, tag])
    setDraft('')
  }

  return (
    <div className="tag-input">
      {value.map((tag) => (
        <Badge key={tag} variant="secondary" className="tag-input__tag">
          {tag}
          <button
            type="button"
            className="tag-input__remove"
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
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault()
            commit()
          } else if (event.key === 'Backspace' && !draft && value.length) {
            onChange(value.slice(0, -1))
          }
        }}
      />
    </div>
  )
}
