'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { PasswordInput } from '@/components/common/password-input'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

/** `next` 由服务端页面用 safeRedirectTarget 校验后传入，这里不再信任 URL */
export function LoginForm({ next }: { next: string }) {
  const { t } = useI18n()
  const router = useRouter()
  const [token, setToken] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!token || pending) return
    setPending(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      if (res.ok) {
        router.replace(next)
        router.refresh()
        return
      }
      setError(
        res.status === 401
          ? t('pages.login.invalid')
          : res.status === 429
            ? t('pages.login.tooMany')
            : res.status === 503
              ? t('pages.login.unconfigured')
              : t('pages.login.failed'),
      )
    } catch {
      setError(t('pages.login.failed'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="admin-token">{t('pages.login.label')}</Label>
        <PasswordInput
          id="admin-token"
          name="token"
          autoFocus
          required
          value={token}
          onChange={(event) => setToken(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'admin-token-error' : undefined}
        />
        {error ? (
          <p id="admin-token-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <Button type="submit" disabled={!token || pending}>
        {pending ? t('pages.login.submitting') : t('pages.login.submit')}
      </Button>
    </form>
  )
}
