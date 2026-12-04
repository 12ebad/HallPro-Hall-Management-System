'use client'

import { memo, useMemo } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, PartyPopper } from 'lucide-react'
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
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">{t('dashboard.upcomingBookings')}</h2>
          <Link href="/bookings" className="text-[11px] font-medium text-brand-600 hover:text-brand-700">
            {t('dashboard.viewAll')}
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">{t('dashboard.noUpcoming')}</p>
        ) : (
          <ul className="space-y-2.5">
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
                      {b.customer?.full_name ?? t('bookings.customer')}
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

      <div className="rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-5 text-white relative overflow-hidden">
        <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
        <div className="absolute -right-2 bottom-2 h-16 w-16 rounded-full bg-white/10" />
        <PartyPopper size={26} className="mb-2 text-white/90" />
        <h3 className="font-semibold leading-snug">{t('dashboard.makeEventsMemorable')}</h3>
        <p className="text-xs text-white/70 mt-1 mb-3">{t('dashboard.bookHall')}</p>
        <Link
          href="/bookings"
          className="inline-flex items-center gap-1.5 bg-white text-brand-700 text-xs font-semibold px-3 py-2 rounded-lg hover:bg-brand-50"
        >
          {t('dashboard.bookNow')} <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  )
}

export default memo(UpcomingBookings)
