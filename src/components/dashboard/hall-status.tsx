'use client'

import { useHallData } from '@/lib/store'
import { useTranslationCtx } from '@/lib/i18n'

export default function HallStatus() {
  const { halls } = useHallData()
  const { t } = useTranslationCtx()
  const activeHall = halls.find((h) => h.is_active) ?? halls[0]

  return (
    <div className="rounded-2xl border border-white/70 bg-white p-5 shadow-card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">{t('dashboard.hallStatus')}</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {t('dashboard.available')}
        </span>
      </div>
      <div
        className="relative h-36 overflow-hidden rounded-xl bg-cover bg-center"
        style={{ backgroundImage: "url('/hall-photo.svg')" }}
        role="img"
        aria-label={activeHall?.name ?? 'Wedding hall'}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1026]/65 via-transparent to-transparent" />
        {activeHall && (
          <div className="absolute inset-x-3 bottom-2.5">
            <div className="truncate text-xs font-semibold text-white">{activeHall.name}</div>
            <div className="truncate text-[10px] text-white/75">
              {activeHall.capacity} guests · {activeHall.location}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
