'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { navItems } from '@/components/layout/nav-items'
import { useTranslationCtx } from '@/lib/i18n'
import type { UserRole } from '@/lib/types'
import { canAccessPath } from '@/lib/permissions'
import { cn } from '@/lib/utils'

export default function MobileNav({ role }: { role: UserRole }) {
  const { t } = useTranslationCtx()
  const pathname = usePathname()
  const visibleNav = navItems
    .filter((item) => canAccessPath(role, item.href))
    .filter((item) => ['/dashboard', '/bookings', '/customers', '/payments', '/settings'].includes(item.href))

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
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
              className={cn(
                'flex flex-col items-center gap-1 px-0.5 py-2.5 text-center text-[9px] font-medium leading-tight transition min-[375px]:text-[10px]',
                active ? 'text-[#6D28D9]' : 'text-slate-500 hover:text-slate-700'
              )}
            >
              <Icon size={20} className="shrink-0" />
              <span className="max-w-full truncate">{t(item.labelKey)}</span>
            </Link>
          )
        })}
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  )
}
