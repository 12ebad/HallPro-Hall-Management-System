'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Wallet,
  Building2,
  BarChart3,
  Settings,
  LogOut,
  Building,
  Loader2,
} from 'lucide-react'

const nav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/bookings', label: 'Bookings', icon: CalendarDays },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/payments', label: 'Payments', icon: Wallet },
  { href: '/halls', label: 'Hall Details', icon: Building2 },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ businessName }: { businessName: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([])
  const restoreFocusRef = useRef(false)

  const activeIndex = nav.findIndex((n) => pathname === n.href || pathname.startsWith(n.href + '/'))

  // Keep focus inside the menu after a sidebar link is activated so the
  // arrow keys keep working without having to click again.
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
      next = (current + 1) % nav.length
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      next = (current - 1 + nav.length) % nav.length
    } else if (e.key === 'Home') {
      next = 0
    } else if (e.key === 'End') {
      next = nav.length - 1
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
    <aside className="hidden md:flex md:w-64 flex-col bg-brand-950 text-slate-200">
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <motion.div
            initial={{ scale: 0.8, rotate: -8, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="h-10 w-10 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-lg shadow-brand-600/30"
          >
            <Building size={20} />
          </motion.div>
          <div>
            <div className="text-base font-semibold leading-tight text-white truncate max-w-[150px]">
              {businessName}
            </div>
            <div className="text-[11px] text-brand-200/70">Hall Management</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" onKeyDown={handleKeyDown}>
        {nav.map((n, i) => {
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
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-950 ${
                active ? 'text-white' : 'text-brand-100/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-lg bg-brand-600 shadow-md shadow-brand-600/30"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <Icon size={18} className="relative z-10" />
              <span className="relative z-10">{n.label}</span>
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
          Logout
        </button>
      </div>

      <div className="px-5 py-4 text-[11px] text-brand-200/50">Book • Manage • Celebrate</div>
    </aside>
  )
}
