'use client'

import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'

export function PasswordInput(props: Omit<React.ComponentProps<typeof InputGroupInput>, 'type'>) {
  const { t } = useI18n()
  const [visible, setVisible] = useState(false)
  const label = visible ? t('showcase.demo.password_hide') : t('showcase.demo.password_show')

  return (
    <InputGroup>
      <InputGroupInput type={visible ? 'text' : 'password'} autoComplete="current-password" {...props} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton size="icon-xs" aria-label={label} aria-pressed={visible} disabled={props.disabled} onClick={() => setVisible((v) => !v)}>
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

/** 简单的强度评估：长度 + 字符种类 */
export function getPasswordStrength(password: string): 0 | 1 | 2 | 3 {
  if (!password) return 0
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++
  return Math.max(1, score) as 1 | 2 | 3
}

export function PasswordStrength({ password }: { password: string }) {
  const { t } = useI18n()
  const score = getPasswordStrength(password)
  const level = (['weak', 'weak', 'medium', 'strong'] as const)[score]

  return (
    <div className="password-strength" data-score={score}>
      <div className="password-strength__bars" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span key={bar} className="password-strength__bar" data-on={score >= bar} />
        ))}
      </div>
      <span className="password-strength__label">
        {t('showcase.demo.strength')}：{score ? t(`showcase.demo.strengthLevels.${level}`) : '—'}
      </span>
    </div>
  )
}
