'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Settings, UsersRound } from 'lucide-react'
import { useTranslationCtx } from '@/lib/i18n'
import { useHallData } from '@/lib/store'
import { canManageUsers } from '@/lib/permissions'
import { cn } from '@/lib/utils'

export default function SettingsTabs() {
  const pathname = usePathname()
  const { t } = useTranslationCtx()
  const { role } = useHallData()

  const tabs = [
    { href: '/settings', labelKey: 'settings.tabProfile', icon: Settings },
    ...(canManageUsers(role)
      ? [{ href: '/settings/team-users', labelKey: 'settings.tabTeam', icon: UsersRound }]
      : []),
  ]

  return (
    <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-slate-700 dark:bg-slate-900">
      {tabs.map((tab) => {
        const Icon = tab.icon
        const active =
          tab.href === '/settings'
            ? pathname === '/settings'
            : pathname === tab.href || pathname.startsWith(tab.href + '/')
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-medium transition sm:flex-none sm:gap-2 sm:px-3.5 sm:text-sm',
              active
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            )}
          >
            <Icon size={15} />
            {t(tab.labelKey)}
          </Link>
        )
      })}
    </div>
  )
}
