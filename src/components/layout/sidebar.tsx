'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { LogOut, Loader2 } from 'lucide-react'
import BrandLogo from '@/components/layout/brand-logo'
import { navItems } from '@/components/layout/nav-items'
import { useTranslationCtx } from '@/lib/i18n'
import { canAccessPath } from '@/lib/permissions'
import type { UserRole } from '@/lib/types'
import { cn } from '@/lib/utils'

export default function Sidebar({
  profileName,
  photo,
  role,
}: {
  profileName?: string
  photo?: string
  role: UserRole
}) {
  const { t } = useTranslationCtx()
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([])
  const restoreFocusRef = useRef(false)
  const visibleNav = navItems.filter((n) => canAccessPath(role, n.href))

  const activeIndex = visibleNav.findIndex((n) => pathname === n.href || pathname.startsWith(n.href + '/'))

  useEffect(() => {
    if (!restoreFocusRef.current) return
    restoreFocusRef.current = false
    const id = requestAnimationFrame(() => {
      const idx = activeIndex === -1 ? 0 : activeIndex
      linkRefs.current[idx]?.focus()
      setFocusedIndex(idx)
    })
    return () => cancelAnimationFrame(id)
  }, [pathname, activeIndex])

  function handleKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    const current = focusedIndex ?? activeIndex
    if (current === -1) return

    let next = current
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      next = (current + 1) % visibleNav.length
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      next = (current - 1 + visibleNav.length) % visibleNav.length
    } else if (e.key === 'Home') {
      next = 0
    } else if (e.key === 'End') {
      next = visibleNav.length - 1
    } else {
      return
    }

    e.preventDefault()
    linkRefs.current[next]?.focus()
    setFocusedIndex(next)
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

  const displayName = profileName?.trim() || 'Admin'
  const initial = displayName.slice(0, 1).toUpperCase() || 'A'

  return (
    <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-60 shrink-0 flex-col bg-[#0B1D3A] text-white">
      <div className="flex justify-center bg-[#0B1D3A] px-3 pb-0.5 pt-2">
        <BrandLogo />
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-1 space-y-0.5" onKeyDown={handleKeyDown}>
        {visibleNav.map((n, i) => {
          const Icon = n.icon
          const active = pathname === n.href || pathname.startsWith(n.href + '/')
          const tabbable = i === (focusedIndex ?? activeIndex)
          return (
            <Link
              key={n.href}
              href={n.href}
              ref={(el) => {
                linkRefs.current[i] = el
              }}
              tabIndex={tabbable ? 0 : -1}
              onFocus={() => setFocusedIndex(i)}
              onClick={() => {
                restoreFocusRef.current = true
              }}
              className={cn(
                'relative flex items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
                active
                  ? 'bg-[#6D28D9] text-white shadow-[0_10px_24px_-12px_rgba(109,40,217,0.9)]'
                  : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
              )}
            >
              <Icon size={18} strokeWidth={2} className="shrink-0" />
              <span className="truncate">{t(n.labelKey)}</span>
            </Link>
          )
        })}
      </nav>

      <div className="px-3 pb-4 pt-1">
        <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.05] p-2.5">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={displayName} className="h-9 w-9 shrink-0 rounded-full object-cover" />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6D28D9] text-sm font-bold text-white">
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-white">{displayName}</div>
            <div className="truncate text-[10px] text-slate-400">Admin / Super Admin</div>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-60"
            aria-label={t('nav.logout')}
            title={t('nav.logout')}
          >
            {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
          </button>
        </div>
      </div>
    </aside>
  )
}
