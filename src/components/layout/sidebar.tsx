'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Building2,
  CalendarDays,
  Users,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
  Tag,
  Loader2,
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
  { href: '/halls', labelKey: 'nav.halls', icon: Building2 },
  { href: '/pricing', labelKey: 'nav.pricing', icon: Tag },
  { href: '/reports', labelKey: 'nav.reports', icon: BarChart3 },
  { href: '/settings', labelKey: 'nav.settings', icon: Settings },
]

export default function Sidebar({ businessName }: { businessName: string }) {
  const { t } = useTranslationCtx()
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([])
  const restoreFocusRef = useRef(false)
  const { role } = useHallData()
  const visibleNav = nav.filter((n) => canAccessPath(role, n.href))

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

  return (
    <aside className="hidden md:flex md:w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="px-6 py-6 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-3">
          <motion.div
            initial={{ scale: 0.8, rotate: -8, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="shrink-0 drop-shadow-lg drop-shadow-brand-600/25"
          >
            <Logo size={40} />
          </motion.div>
          <div>
            <div className="text-base font-semibold leading-tight text-slate-900 dark:text-slate-100 truncate max-w-[150px]">
              {businessName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{t('app.tagline')}</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" onKeyDown={handleKeyDown}>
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
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${
                active
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100'
              }`}
            >
              <Icon size={18} className="relative z-10" />
              <span className="relative z-10">{t(n.labelKey)}</span>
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
    </aside>
  )
}
