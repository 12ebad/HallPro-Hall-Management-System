'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, CalendarDays, LayoutDashboard, Settings, Tag, Users, Wallet } from 'lucide-react'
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
  { href: '/settings', labelKey: 'nav.settings', icon: Settings },
]

export default function MobileNav() {
  const { t } = useTranslationCtx()
  const pathname = usePathname()
  const { role } = useHallData()
  const visibleNav = nav.filter((item) => canAccessPath(role, item.href))

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden dark:border-slate-700 dark:bg-slate-900/95">
      <div
        className="grid"
        style={{ gridTemplateColumns: `repeat(${visibleNav.length}, minmax(0, 1fr))` }}
      >
        {visibleNav.map((item) => {
          const Icon = item.icon
          const active = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-0.5 py-2.5 text-[10px] font-medium transition ${
                active
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon size={20} />
              {t(item.labelKey)}
            </Link>
          )
        })}
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  )
}
