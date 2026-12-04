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
  const [email, setEmail] = useState('admin@hall.com')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetRequested, setResetRequested] = useState(false)

  // Demo credentials - always accepted
  const DEMO_EMAIL = 'admin@hall.com'
  const DEMO_PASSWORD = 'admin123'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    
    // If reset was requested, clear storage and reload
    if (resetRequested) {
      setResetRequested(false)
      // Clear all localStorage related to the app demo
      localStorage.removeItem('hallpro_preferences_v1')
      localStorage.removeItem('hallpro_profile_v1')
      localStorage.removeItem('hallpro_demo_v1')
      // Set demo credentials for after reset
      setEmail(DEMO_EMAIL)
      setPassword(DEMO_PASSWORD)
      // Reload page after a short delay
      setTimeout(() => {
        window.location.reload()
      }, 300)
      return
    }
    
    setError('')
    setLoading(true)
    
    // Check if these are demo credentials - always accept them
    const isDemoLogin = email === DEMO_EMAIL && password === DEMO_PASSWORD
    
    if (isDemoLogin) {
      // Demo login - just redirect
      router.push(redirectTo || '/dashboard')
      router.refresh()
      return
    }
    
    // For non-demo credentials, use Supabase auth
    const { error: authError } = await createClient().auth.signInWithPassword({ email, password })
    if (authError) {
      // Show error only when both fields have content (not empty)
      if (email.trim() !== '' && password.trim() !== '') {
        setError(t('auth.wrongCredentials'))
      }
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

      {/* Reset Demo Login button - visible below error box */}
      {resetRequested ? (
        <p className="text-sm text-emerald-600 bg-emerald-50 rounded-lg px-3 py-2">
          {t('auth.loginReset')}
        </p>
      ) : (
        <Button
          type="button"
          onClick={() => setResetRequested(true)}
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
