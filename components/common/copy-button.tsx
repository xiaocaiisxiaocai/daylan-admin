'use client'

import { CheckIcon, CopyIcon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'

export function CopyButton({
  value,
  label,
  variant = 'outline',
}: {
  value: string
  label?: string
  variant?: 'outline' | 'ghost' | 'secondary'
}) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [copied])

  const Icon = copied ? CheckIcon : CopyIcon
  const text = copied ? t('common.copied') : (label ?? t('common.copy'))

  return (
    <Button
      variant={variant}
      size={label ? 'default' : 'icon'}
      aria-label={label ? undefined : text}
      onClick={async () => {
        await navigator.clipboard.writeText(value)
        setCopied(true)
      }}
    >
      <Icon data-icon={label ? 'inline-start' : undefined} />
      {label ? text : null}
      <span className="sr-only" aria-live="polite">
        {copied ? t('common.copied') : ''}
      </span>
    </Button>
  )
}
