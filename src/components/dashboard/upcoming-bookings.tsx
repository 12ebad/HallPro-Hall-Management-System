'use client'

import { memo, useMemo } from 'react'
import Link from 'next/link'
import type { BookingWithRelations } from '@/lib/types'
import { cn, todayISO } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function statusPill(status: string) {
  switch (status) {
    case 'Confirmed':
      return 'bg-emerald-50 text-emerald-700'
    case 'Pending':
      return 'bg-amber-50 text-amber-700'
    case 'Cancelled':
      return 'bg-rose-50 text-rose-600'
    case 'Booked':
      return 'bg-violet-50 text-violet-700'
    default:
      return 'bg-slate-100 text-slate-600'
  }
}

function UpcomingBookings({ bookings }: { bookings: BookingWithRelations[] }) {
  const { t } = useTranslationCtx()
  const upcoming = useMemo(() => {
    const today = todayISO()
    const active = bookings.filter((b) => b.status !== 'Cancelled')
    const byTime = (a: BookingWithRelations, b: BookingWithRelations) =>
      (a.event_date + a.start_time).localeCompare(b.event_date + b.start_time)
    const future = active
      .filter((b) => b.event_date >= today)
      .sort(byTime)
    if (future.length > 0) return future.slice(0, 5)
    // Keep the widget useful when all stored bookings are in the past.
    return active
      .filter((b) => b.event_date < today)
      .sort((a, b) => byTime(b, a))
      .slice(0, 5)
  }, [bookings])

  return (
    <div className="rounded-2xl border border-white/70 bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">{t('dashboard.upcomingBookings')}</h2>
        <Link
          href="/bookings"
          className="text-xs font-semibold text-[#6D28D9] transition hover:text-[#5B21B6]"
        >
          {t('dashboard.viewAll')}
        </Link>
      </div>

      {upcoming.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">{t('dashboard.noUpcoming')}</p>
      ) : (
        <ul className="space-y-3">
          {upcoming.map((b) => {
            const d = new Date(b.event_date + 'T00:00:00')
            return (
              <li
                key={b.id}
                className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-[#F6F7FB]"
              >
                <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#F1EBFF]">
                  <span className="text-sm font-bold leading-none text-[#6D28D9]">{d.getDate()}</span>
                  <span className="mt-0.5 text-[9px] font-semibold uppercase text-[#8B7BC7]">
                    {MONTHS_SHORT[d.getMonth()]}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-800">
                    {b.customer_name || t('bookings.customer')}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-400">
                    {t('event.' + b.event_type)} · {b.start_time}
                  </div>
                </div>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                    statusPill(b.status)
                  )}
                >
                  {t('status.' + b.status)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default memo(UpcomingBookings)
