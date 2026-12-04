'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2, LogIn, Redo } from 'lucide-react'
import { Button, Input, Label } from '@/components/ui/field'
import { useTranslationCtx } from '@/lib/i18n'
import { createClient } from '@/lib/supabase/client'

export default function LoginForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter()
  const { t } = useTranslationCtx()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetSuccess, setResetSuccess] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    // Check if Reset was clicked
    if (resetSuccess) {
      setResetSuccess(false)
      localStorage.removeItem('hallpro_preferences_v1')
      localStorage.removeItem('hallpro_profile_v1')
      setEmail('admin@hall.com')
      setPassword('admin123')
      setResetSuccess(false)
      setError(t('auth.loginReset'))
      setLoading(false)
      return
    }
    setError('')
    setLoading(true)
    const { error: authError } = await createClient().auth.signInWithPassword({ email, password })
    if (authError) {
      setError(t('auth.wrongCredentials'))
      setLoading(false)
      return
    }
    router.push(redirectTo || '/dashboard')
    router.refresh()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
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

      {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}

      {/* Reset Demo Login button */}
      {resetSuccess ? (
        <p className="text-sm text-emerald-600 bg-emerald-50 rounded-lg px-3 py-2">
          {t('auth.loginReset')}
        </p>
      ) : (
        <Button
          type="button"
          onClick={() => setResetSuccess(true)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Redo size={16} /> {t('auth.loginReset')}
        </Button>
      )}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
        {t('auth.signIn')}
      </Button>
    </form>
  )
}
