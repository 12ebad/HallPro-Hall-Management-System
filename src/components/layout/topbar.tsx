'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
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
  Tag,
  LogOut,
  Loader2,
  User,
} from 'lucide-react'
import Logo from '@/components/ui/logo'
import { useTranslationCtx } from '@/lib/i18n'
import { useHallData } from '@/lib/store'
import { canAccessPath } from '@/lib/permissions'

const nav = [
  { href: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { href: '/bookings', labelKey: 'nav.bookings', icon: CalendarDays },
  { href: '/customers', labelKey: 'nav.customers', icon: Users },
  { href: '/payments', labelKey: 'nav.payments', icon: Wallet },
  { href: '/pricing', labelKey: 'nav.pricing', icon: Tag },
  { href: '/reports', labelKey: 'nav.reports', icon: BarChart3 },
  { href: '/settings', labelKey: 'nav.settings', icon: Settings },
]

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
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

export default function Topbar({
  businessName,
  userEmail,
  profileName,
  photo,
}: {
  businessName: string
  userEmail: string | null
  profileName?: string
  photo?: string
}) {
  const { t, language, setLanguage } = useTranslationCtx()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const { role } = useHallData()
  const visibleNav = nav.filter((n) => canAccessPath(role, n.href))
  const profileRef = useRef<HTMLDivElement>(null)
  const name = profileName?.trim() || (userEmail ? displayName(userEmail) : t('common.administrator'))
  const avatarInitials = initials(name)

  useEffect(() => {
    setProfileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!profileOpen) return
    function onPointerDown(e: PointerEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setProfileOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [profileOpen])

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
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-slate-200 dark:border-slate-700 dark:bg-slate-900/80 overflow-visible">
        <div className="h-16 px-4 md:px-6 flex items-center gap-3">
          <button
            onClick={() => setOpen(true)}
            className="md:hidden p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('common.openMenu')}
          >
            <Menu size={20} />
          </button>

          <form onSubmit={submitSearch} className="flex-1 min-w-0 max-w-xl">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('bookings.searchPlaceholder')}
                aria-label={t('common.search')}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-100/80 border border-transparent rounded-xl focus:bg-white focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:bg-slate-800 dark:text-slate-200 dark:focus:bg-slate-700"
              />
            </div>
          </form>

          <div className="ml-auto flex items-center gap-2 md:gap-3">
            {!userEmail && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full bg-brand-100 text-brand-800 dark:bg-brand-900/30 dark:text-brand-300">
                {t('common.demoData')}
              </span>
            )}
            <button
              onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
              className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
              aria-label={t('settings.language')}
              title={t('settings.language')}
            >
              <Globe size={16} />
              <span className="text-[10px] font-medium">{language.toUpperCase()}</span>
            </button>
            <div ref={profileRef} className="relative flex items-center pl-2 md:pl-3 md:border-l md:border-slate-200 dark:border-slate-700 mr-1 sm:mr-2">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label={t('settings.myProfile')}
                className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-1.5 transition hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
              >
                {photo ? (
                  <img
                    src={photo}
                    alt={name}
                    className="h-9 w-9 rounded-full object-cover border border-white dark:border-transparent"
                  />
                ) : (
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center text-sm font-semibold shadow-sm shadow-brand-600/30">
                    {avatarInitials}
                  </div>
                )}
                <div className="hidden sm:block leading-tight text-left">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 max-w-[160px] truncate">
                    {name}
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500">
                    {userEmail ? t('roles.' + role) : t('common.demoMode')}
                  </div>
                </div>
                <ChevronDown
                  size={16}
                  className={`hidden sm:block text-slate-400 dark:text-slate-500 transition-transform ${profileOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-800"
                >
                  <Link
                    href="/settings#profile"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <User size={16} />
                    {t('settings.myProfile')}
                  </Link>
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Settings size={16} />
                    {t('nav.settings')}
                  </Link>
                  <div className="my-1.5 border-t border-slate-100 dark:border-slate-700" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false)
                      void logout()
                    }}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                    {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
                    {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="relative h-full w-72 max-w-[80%] bg-white text-slate-900 flex flex-col animate-fade-in dark:bg-slate-900 dark:text-slate-100">
            <div className="px-6 py-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 shrink-0 drop-shadow-lg drop-shadow-brand-600/25">
                  <Logo size={40} />
                </div>
                <div>
                  <div className="text-base font-semibold leading-tight truncate max-w-[130px]">
                    {businessName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{t('app.tagline')}</div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t('common.close')}
              >
                <X size={18} />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {visibleNav.map((n) => {
                const Icon = n.icon
                const active = pathname === n.href || pathname.startsWith(n.href + '/')
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                      active
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon size={18} />
                    {t(n.labelKey)}
                  </Link>
                )
              })}
            </nav>
            <div className="px-3 py-3 border-t border-slate-200 dark:border-slate-700">
              <button
                onClick={logout}
                disabled={loggingOut}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100 disabled:opacity-60"
              >
                {loggingOut ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />}
                {t('nav.logout')}
              </button>
            </div>
            <div className="px-6 py-4 text-[10px] text-slate-400 dark:text-slate-500">{t('sidebar.bookManageCelebrate')}</div>
          </div>
        </div>
      )}
    </>
  )
}
