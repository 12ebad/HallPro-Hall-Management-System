'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2, LogIn } from 'lucide-react'
import { Button, Input, Label } from '@/components/ui/field'
import { useTranslationCtx } from '@/lib/i18n'
import { createClient } from '@/lib/supabase/client'

export default function LoginForm({ inactive = false }: { inactive?: boolean }) {
  const router = useRouter()
  const { t } = useTranslationCtx()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)

    try {
      const { error: authError } = await createClient().auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (authError) {
        setError(t('auth.wrongCredentials'))
        setLoading(false)
        return
      }

      router.push('/')
      router.refresh()
    } catch {
      setError(t('auth.wrongCredentials'))
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {inactive && !error && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          {t('auth.accountInactive')}
        </p>
      )}
      <div>
        <Label htmlFor="email">{t('auth.email')}</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('auth.emailPlaceholder')}
        />
      </div>
      <div>
        <Label htmlFor="password">{t('auth.password')}</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t('auth.passwordPlaceholder')}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
        {t('auth.signIn')}
      </Button>
    </form>
  )
}
