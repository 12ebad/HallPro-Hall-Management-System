'use client'

import Link from 'next/link'
import { CalendarPlus, CreditCard, PackagePlus, ReceiptText } from 'lucide-react'
import { useHallData } from '@/lib/store'
import { useTranslationCtx } from '@/lib/i18n'
import { canAccessPath } from '@/lib/permissions'
import { cn } from '@/lib/utils'

const actions = [
  {
    href: '/bookings?new=1',
    basePath: '/bookings',
    labelKey: 'dashboard.newBooking',
    icon: CalendarPlus,
    tone: 'bg-[#EDE9FE] text-[#6D28D9]',
  },
  {
    href: '/payments?new=1',
    basePath: '/payments',
    labelKey: 'dashboard.recordPayment',
    icon: CreditCard,
    tone: 'bg-[#DCFCE7] text-[#15803D]',
  },
  {
    href: '/expenses?new=1',
    basePath: '/expenses',
    labelKey: 'dashboard.addExpense',
    icon: ReceiptText,
    tone: 'bg-[#FFEDD5] text-[#C2410C]',
  },
  {
    href: '/halls?new=1',
    basePath: '/halls',
    labelKey: 'dashboard.addItem',
    icon: PackagePlus,
    tone: 'bg-[#E0F2FE] text-[#0369A1]',
  },
]

export default function QuickActions() {
  const { t } = useTranslationCtx()
  const { role } = useHallData()
  const visible = actions.filter((a) => canAccessPath(role, a.basePath))

  return (
    <div className="rounded-2xl border border-white/70 bg-white p-5 shadow-card dark:bg-slate-900">
      <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-slate-100">
        {t('dashboard.quickActions')}
      </h2>
      <div className="grid grid-cols-2 gap-2.5">
        {visible.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center gap-2.5 rounded-xl border border-[#F0F1F6] p-2.5 transition hover:border-violet-200 hover:bg-[#FBFAFF]"
            >
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', action.tone)}>
                <Icon size={15} />
              </span>
              <span className="text-[11px] font-semibold leading-tight text-slate-700 dark:text-slate-200">
                {t(action.labelKey)}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
