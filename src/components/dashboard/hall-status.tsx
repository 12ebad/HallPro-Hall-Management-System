'use client'

import { useHallData } from '@/lib/store'
import { useTranslationCtx } from '@/lib/i18n'
import { todayISO } from '@/lib/utils'

export default function HallStatus() {
  const { halls, bookings } = useHallData()
  const { t } = useTranslationCtx()
  const activeHall = halls.find((h) => h.is_active) ?? halls[0]
  const today = todayISO()
  const bookedToday = activeHall
    ? bookings.some(
        (b) =>
          b.hall_id === activeHall.id &&
          b.event_date === today &&
          b.status !== 'Cancelled'
      )
    : false

  return (
    <div className="rounded-2xl border border-white/70 bg-white p-5 shadow-card dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t('dashboard.hallStatus')}</h2>
        <span
          className={
            bookedToday
              ? 'inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700'
              : 'inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700'
          }
        >
          <span className={bookedToday ? 'h-2 w-2 rounded-full bg-amber-500' : 'h-2 w-2 rounded-full bg-emerald-500'} />
          {bookedToday ? t('dashboard.confirmed') : t('dashboard.available')}
        </span>
      </div>
      <div
        className="relative h-36 overflow-hidden rounded-xl bg-cover bg-center"
        style={{ backgroundImage: "url('/hall-photo.svg')" }}
        role="img"
        aria-label={activeHall?.name ?? 'Wedding hall'}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1026]/65 via-transparent to-transparent" />
        {activeHall ? (
          <div className="absolute inset-x-3 bottom-2.5">
            <div className="truncate text-xs font-semibold text-white">{activeHall.name}</div>
            <div className="truncate text-[10px] text-white/75">
              {activeHall.capacity} guests · {activeHall.location}
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-white/80">
            No halls yet
          </div>
        )}
      </div>
    </div>
  )
}
