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
  LogOut,
  Loader2,
  User,
  Bell,
  Settings as SettingsIcon,
} from 'lucide-react'
import BrandLogo from '@/components/layout/brand-logo'
import { getPageTitleKey, navItems } from '@/components/layout/nav-items'
import { useTranslationCtx } from '@/lib/i18n'
import { canAccessPath } from '@/lib/permissions'
import type { UserRole } from '@/lib/types'
import { cn } from '@/lib/utils'

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'A'
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase()
  return parts[0].slice(0, 1).toUpperCase()
}

function displayName(email: string | null): string {
  if (!email) return 'Admin'
  const name = email.split('@')[0].replace(/[._-]+/g, ' ').trim()
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ')
}

export default function Topbar({
  userEmail,
  profileName,
  photo,
  role,
  onToggleSidebar,
}: {
  userEmail: string | null
  profileName?: string
  photo?: string
  role: UserRole
  onToggleSidebar?: () => void
}) {
  const { t, language, setLanguage } = useTranslationCtx()
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)
  const visibleNav = navItems.filter((n) => canAccessPath(role, n.href))
  const pageTitleKey = getPageTitleKey(pathname)
  const name = profileName?.trim() || (userEmail ? displayName(userEmail) : 'Admin')
  const avatarInitial = initials(name)

  useEffect(() => {
    setProfileOpen(false)
    setMobileSearchOpen(false)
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
    setMobileSearchOpen(false)
    router.push(q ? `/bookings?q=${encodeURIComponent(q)}` : '/bookings')
  }

  function handleMenuClick() {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setOpen(true)
    } else {
      onToggleSidebar?.()
    }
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
      <header className="sticky top-0 z-30 border-b border-[#ECEEF5] bg-white">
        <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-4 md:h-[72px] md:px-6">
          <button
            type="button"
            onClick={handleMenuClick}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-[#F6F7FB]"
            aria-label={t('common.openMenu')}
          >
            <Menu size={21} />
          </button>

          <h1 className="min-w-0 flex-1 truncate text-base font-bold text-slate-900 sm:flex-none sm:text-lg">
            {t(pageTitleKey)}
          </h1>

          <form onSubmit={submitSearch} className="hidden min-w-0 flex-1 max-w-xl sm:block">
            <div className="relative min-w-0">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search bookings, customers..."
                aria-label={t('common.search')}
                className="w-full min-w-0 rounded-xl border border-transparent bg-[#F6F7FB] py-2 pl-9 pr-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100 sm:py-2.5 sm:pl-10 sm:pr-3"
              />
            </div>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 md:gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-[#F6F7FB] sm:hidden"
              aria-label={mobileSearchOpen ? t('common.close') : t('common.search')}
              aria-expanded={mobileSearchOpen}
            >
              {mobileSearchOpen ? <X size={19} /> : <Search size={19} />}
            </button>

            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
              className="hidden sm:flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-slate-500 transition hover:bg-[#F6F7FB]"
              aria-label={t('settings.language')}
              title={t('settings.language')}
            >
              <Globe size={17} />
              <span className="text-[10px] font-semibold">{language.toUpperCase()}</span>
            </button>

            <button
              type="button"
              className="relative hidden h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-[#F6F7FB] sm:flex"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={19} />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
            </button>

            <div ref={profileRef} className="relative flex items-center">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label={t('settings.myProfile')}
                className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-1.5 transition hover:bg-[#F6F7FB] focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
              >
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt={name} className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#6D28D9] text-sm font-bold text-white shadow-[0_8px_18px_-10px_rgba(109,40,217,0.9)]">
                    {avatarInitial}
                  </div>
                )}
                <div className="hidden sm:block text-left leading-tight">
                  <div className="max-w-[110px] truncate text-[13px] font-semibold text-slate-800">
                    {name}
                  </div>
                  <div className="text-[10.5px] text-slate-400">Admin</div>
                </div>
                <ChevronDown
                  size={15}
                  className={cn('hidden sm:block text-slate-400 transition-transform', profileOpen && 'rotate-180')}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-100 bg-white py-1.5 shadow-soft"
                >
                  <div className="px-3.5 py-2 sm:hidden">
                    <div className="text-sm font-semibold text-slate-800">{name}</div>
                    <div className="text-xs text-slate-400">Admin</div>
                  </div>
                  <Link
                    href="/settings#profile"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition hover:bg-[#F6F7FB]"
                  >
                    <User size={16} />
                    {t('settings.myProfile')}
                  </Link>
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-slate-700 transition hover:bg-[#F6F7FB]"
                  >
                    <SettingsIcon size={16} />
                    {t('nav.settings')}
                  </Link>
                  <div className="my-1.5 border-t border-slate-100" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false)
                      void logout()
                    }}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                  >
                    {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
                    {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileSearchOpen && (
          <form onSubmit={submitSearch} className="border-t border-[#ECEEF5] px-3 py-2.5 sm:hidden">
            <div className="relative">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search bookings, customers..."
                aria-label={t('common.search')}
                autoFocus
                className="w-full min-w-0 rounded-xl border border-violet-200 bg-[#F6F7FB] py-2.5 pl-9 pr-3 text-base text-slate-700 placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
              />
            </div>
          </form>
        )}
      </header>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-[#0B1026]/50" onClick={() => setOpen(false)} />
          <div className="relative flex h-full w-72 max-w-[82%] flex-col bg-[#0B1D3A] text-white animate-fade-in">
            <div className="relative flex justify-center px-5 pb-2 pt-5">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
                aria-label={t('common.close')}
              >
                <X size={18} />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
              {visibleNav.map((n) => {
                const Icon = n.icon
                const active = pathname === n.href || pathname.startsWith(n.href + '/')
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition',
                      active
                        ? 'bg-[#6D28D9] text-white'
                        : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                    )}
                  >
                    <Icon size={18} />
                    {t(n.labelKey)}
                  </Link>
                )
              })}
            </nav>
            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={logout}
                disabled={loggingOut}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 disabled:opacity-60"
              >
                {loggingOut ? <Loader2 size={17} className="animate-spin" /> : <LogOut size={17} />}
                {t('nav.logout')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
