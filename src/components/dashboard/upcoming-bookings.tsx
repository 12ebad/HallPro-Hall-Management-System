'use client'

import { memo, useMemo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import type { BookingWithRelations } from '@/lib/types'
import { cn, statusColor, todayISO } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function UpcomingBookings({ bookings }: { bookings: BookingWithRelations[] }) {
  const { t } = useTranslationCtx()
  const upcoming = useMemo(() => {
    const today = todayISO()
    return bookings
      .filter((b) => b.event_date >= today && b.status !== 'Cancelled')
      .sort((a, b) => (a.event_date + a.start_time).localeCompare(b.event_date + b.start_time))
      .slice(0, 5)
  }, [bookings])

  return (
    <div className="h-full">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 h-full flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">{t('dashboard.upcomingBookings')}</h2>
          <Link href="/bookings" className="text-[11px] font-medium text-brand-600 hover:text-brand-700">
            {t('dashboard.viewAll')}
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-400 flex flex-1 items-center justify-center py-10 text-center">{t('dashboard.noUpcoming')}</p>
        ) : (
          <ul className="space-y-3 flex-1 overflow-y-auto">
            {upcoming.map((b, i) => {
              const d = new Date(b.event_date + 'T00:00:00')
              return (
                <motion.li
                  key={b.id}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.06 }}
                  className="flex items-center gap-3"
                >
                  <div className="h-11 w-11 rounded-xl bg-brand-50 border border-brand-100 flex flex-col items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-brand-700 leading-none">{d.getDate()}</span>
                    <span className="text-[9px] text-brand-500 uppercase">{t('months.' + MONTHS_SHORT[d.getMonth()])}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-800 truncate">
                      {b.customer_name || t('bookings.customer')}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{t('event.' + b.event_type)}</div>
                  </div>
                  <span className={cn('text-[10px] px-2 py-0.5 rounded-full shrink-0', statusColor(b.status))}>
                    {t('status.' + b.status)}
                  </span>
                </motion.li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

export default memo(UpcomingBookings)
