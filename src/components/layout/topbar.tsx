'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  Menu,
  Search,
  Globe,
  ChevronDown,
  X,
  LayoutDashboard,
  CalendarDays,
  Users,
  Wallet,
  BarChart3,
  Settings,
  Building,
  LogOut,
  Loader2,
} from 'lucide-react'
import { useTranslationCtx } from '@/lib/i18n'

const nav = [
  { href: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { href: '/bookings', labelKey: 'nav.bookings', icon: CalendarDays },
  { href: '/customers', labelKey: 'nav.customers', icon: Users },
  { href: '/payments', labelKey: 'nav.payments', icon: Wallet },
  { href: '/reports', labelKey: 'nav.reports', icon: BarChart3 },
  { href: '/settings', labelKey: 'nav.settings', icon: Settings },
]

function initials(email: string | null): string {
  if (!email) return 'AD'
  const name = email.split('@')[0].replace(/[._-]+/g, ' ').trim()
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function displayName(email: string | null): string {
  if (!email) return 'Administrator'
  const name = email.split('@')[0].replace(/[._-]+/g, ' ').trim()
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ')
}

export default function Topbar({ businessName, userEmail }: { businessName: string; userEmail: string | null }) {
  const { t, language, setLanguage } = useTranslationCtx()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  function submitSearch(e: React.FormEvent) {
    e.preventDefault()
    const q = query.trim()
    router.push(q ? `/bookings?q=${encodeURIComponent(q)}` : '/bookings')
  }

  async function logout() {
    setLoggingOut(true)
    try {
      const { createClient } = await import('@/lib/supabase/client')
      await createClient().auth.signOut()
    } catch (err) {
      console.error('[auth] sign out failed:', err)
    } finally {
      router.push('/login')
      router.refresh()
    }
  }

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200 dark:border-slate-700">
        <div className="h-16 px-4 md:px-6 flex items-center gap-3">
          <button
            onClick={() => setOpen(true)}
            className="md:hidden p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <form onSubmit={submitSearch} className="flex-1 max-w-xl">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('bookings.searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-100/80 border border-transparent rounded-xl focus:bg-white focus:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:bg-slate-800 dark:text-slate-200 dark:focus:bg-slate-700"
              />
            </div>
          </form>

          <div className="ml-auto flex items-center gap-2 md:gap-3">
            {!userEmail && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                {t('common.demoData')}
              </span>
            )}
            <button
              onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
              className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('settings.language')}
              title={t('settings.language')}
            >
              <Globe size={19} />
            </button>
            <div className="hidden sm:flex items-center gap-2.5 pl-2 md:pl-3 md:border-l md:border-slate-200 dark:border-slate-700">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center text-sm font-semibold">
                {initials(userEmail)}
              </div>
              <div className="leading-tight">
                <div className="text-sm font-medium text-slate-800 dark:text-slate-100 max-w-[160px] truncate">
                  {displayName(userEmail)}
                </div>
                <div className="text-[11px] text-slate-400 dark:text-slate-500">
                  {userEmail ? t('common.administrator') : t('common.demoMode')}
                </div>
              </div>
              <ChevronDown size={16} className="text-slate-400" />
            </div>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="relative h-full w-72 max-w-[80%] bg-brand-950 text-slate-200 flex flex-col animate-fade-in">
            <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-brand-600 flex items-center justify-center text-white">
                  <Building size={20} />
                </div>
                <div>
                  <div className="text-base font-semibold text-white truncate max-w-[130px]">
                    {businessName}
                  </div>
                  <div className="text-[11px] text-brand-200/70">{t('app.tagline')}</div>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
                <X size={18} />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {nav.map((n) => {
                const Icon = n.icon
                const active = pathname === n.href || pathname.startsWith(n.href + '/')
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                      active ? 'bg-brand-600 text-white' : 'text-brand-100/70 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon size={18} />
                    {t(n.labelKey)}
                  </Link>
                )
              })}
            </nav>
            <div className="px-3 py-3 border-t border-white/10">
              <button
                onClick={logout}
                disabled={loggingOut}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-brand-100/70 hover:bg-white/5 hover:text-white transition disabled:opacity-60"
              >
                {loggingOut ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />}
                {t('nav.logout')}
              </button>
            </div>
            <div className="px-5 py-4 text-[11px] text-brand-200/50">{t('sidebar.bookManageCelebrate')}</div>
          </div>
        </div>
      )}
    </>
  )
}
