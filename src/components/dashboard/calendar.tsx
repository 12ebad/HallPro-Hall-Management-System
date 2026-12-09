'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, MapPin, Phone, Clock, ArrowRight } from 'lucide-react'
import Modal from '@/components/ui/modal'
import { useHallData } from '@/lib/store'
import type { BookingWithRelations } from '@/lib/types'
import { cn, eventColor, formatCurrency, formatDateLong, statusColor } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'

type View = 'Month' | 'Week' | 'Day'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function pad(n: number) {
  return String(n).padStart(2, '0')
}
function toKey(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function startOfWeek(d: Date) {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  s.setDate(s.getDate() - s.getDay())
  return s
}

export default function BookingCalendar({ bookings }: { bookings: BookingWithRelations[] }) {
  const { settings } = useHallData()
  const { t } = useTranslationCtx()
  const [view, setView] = useState<View>('Month')
  const [cursor, setCursor] = useState<Date>(() => new Date())
  const [selected, setSelected] = useState<Date | null>(null)

  const byDate = useMemo(() => {
    const map = new Map<string, BookingWithRelations[]>()
    for (const b of bookings) {
      if (b.status === 'Cancelled') continue
      const arr = map.get(b.event_date) ?? []
      arr.push(b)
      map.set(b.event_date, arr)
    }
    for (const arr of map.values()) arr.sort((a, b) => a.start_time.localeCompare(b.start_time))
    return map
  }, [bookings])

  const todayKey = toKey(new Date())

  function shift(dir: number) {
    setCursor((c) => {
      const d = new Date(c)
      if (view === 'Month') d.setMonth(d.getMonth() + dir)
      else if (view === 'Week') d.setDate(d.getDate() + dir * 7)
      else d.setDate(d.getDate() + dir)
      return d
    })
  }

  function cycleView(dir: number) {
    const order: View[] = ['Month', 'Week', 'Day']
    setView((v) => order[(order.indexOf(v) + dir + order.length) % order.length])
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      shift(-1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      shift(1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      cycleView(-1)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      cycleView(1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setCursor(new Date())
    }
  }

  const title = useMemo(() => {
    const monthName = (m: number) => t('months.' + MONTHS[m])
    if (view === 'Month') return `${monthName(cursor.getMonth())} ${cursor.getFullYear()}`
    if (view === 'Day') return formatDateLong(cursor)
    const start = startOfWeek(cursor)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return `${monthName(start.getMonth()).slice(0, 3)} ${start.getDate()} – ${monthName(end.getMonth()).slice(0, 3)} ${end.getDate()}, ${end.getFullYear()}`
  }, [cursor, view, t])

  const monthCells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const start = new Date(first)
    start.setDate(first.getDate() - first.getDay())
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return d
    })
  }, [cursor])

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursor)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return d
    })
  }, [cursor])

  const selectedBookings = selected ? byDate.get(toKey(selected)) ?? [] : []

  return (
    <div
      className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 outline-none focus-visible:ring-2 focus-visible:ring-brand-200"
      tabIndex={0}
      role="region"
      aria-label={t('calendar.ariaCalendar')}
      onKeyDown={handleKeyDown}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shift(-1)}
            className="h-9 w-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 active:bg-slate-100"
            aria-label={t('calendar.previous')}
            title={t('calendar.previous')}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            className="h-9 w-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 active:bg-slate-100"
            aria-label={t('calendar.next')}
            title={t('calendar.next')}
          >
            <ChevronRight size={17} />
          </button>
          <h2 className="text-base font-semibold text-slate-900 ml-1">{title}</h2>
        </div>
        <div className="sm:ml-auto flex items-center gap-1 bg-slate-100 rounded-lg p-1">
          {(['Month', 'Week', 'Day'] as View[]).map((v) => (
            <button
              type="button"
              key={v}
              onClick={() => setView(v)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-md transition',
                view === v ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              )}
            >
              {t('calendar.' + v.toLowerCase())}
            </button>
          ))}
        </div>
      </div>

      {view === 'Month' && (
        <div>
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((w) => (
              <div key={w} className="text-xs font-medium text-slate-400 text-center py-1.5">
                {t('weekdays.' + w)}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((d) => {
              const key = toKey(d)
              const inMonth = d.getMonth() === cursor.getMonth()
              const dayBookings = byDate.get(key) ?? []
              const isToday = key === todayKey
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => setSelected(d)}
                  className={cn(
                    'min-h-[84px] rounded-lg border p-1.5 text-left align-top transition hover:border-brand-300 hover:bg-brand-50/40',
                    inMonth ? 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800' : 'border-transparent bg-slate-50/50 dark:border-transparent dark:bg-slate-900/30',
                    isToday && 'ring-2 ring-brand-500 ring-inset'
                  )}
                >
                  <div
                    className={cn(
                      'text-sm font-semibold mb-1',
                      inMonth
                        ? 'text-slate-900 dark:text-slate-100'
                        : 'text-slate-400 dark:text-slate-500',
                      isToday && 'text-brand-600 dark:text-brand-400'
                    )}
                  >
                    {d.getDate()}
                  </div>
                  <div className="space-y-0.5">
                    {dayBookings.slice(0, 2).map((b) => (
                      <div
                        key={b.id}
                        className={cn('text-[10px] px-1.5 py-0.5 rounded truncate', eventColor(b.event_type))}
                      >
                        {t('event.' + b.event_type)}
                      </div>
                    ))}
                    {dayBookings.length > 2 && (
                      <div className="text-[10px] text-slate-400 pl-1">+{dayBookings.length - 2} {t('calendar.more')}</div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {view === 'Week' && (
        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((d) => {
            const key = toKey(d)
            const dayBookings = byDate.get(key) ?? []
            const isToday = key === todayKey
            return (
              <div key={key} className="min-h-[220px]">
                <button
                  type="button"
                  onClick={() => setSelected(d)}
                  className={cn(
                    'w-full rounded-lg px-2 py-1.5 mb-1.5 text-center',
                    isToday ? 'bg-brand-600 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-700/50'
                  )}
                >
                  <div className="text-[10px] uppercase opacity-80">{t('weekdays.' + WEEKDAYS[d.getDay()])}</div>
                  <div className="text-base font-semibold">{d.getDate()}</div>
                </button>
                <div className="space-y-1">
                  {dayBookings.map((b) => (
                    <button
                      type="button"
                      key={b.id}
                      onClick={() => setSelected(d)}
                      className={cn('w-full text-left text-[10px] px-1.5 py-1 rounded', eventColor(b.event_type))}
                    >
                      <div className="font-medium truncate">{t('event.' + b.event_type)}</div>
                      <div className="opacity-80 truncate">{b.start_time}</div>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {view === 'Day' && (
        <div>
          <div className="text-sm text-slate-500 mb-3">{formatDateLong(cursor)}</div>
          {(byDate.get(toKey(cursor)) ?? []).length === 0 ? (
            <div className="text-sm text-slate-400 py-10 text-center">{t('calendar.noBookingsDay')}</div>
          ) : (
            <div className="space-y-2">
              {(byDate.get(toKey(cursor)) ?? []).map((b) => (
                <div key={b.id} className="flex items-center gap-3 border border-slate-100 rounded-xl p-3">
                  <div className="text-xs font-medium text-slate-500 w-24">{b.start_time} – {b.end_time}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-800 truncate">
                      {b.customer?.full_name ?? t('calendar.customerLabel')} · {t('event.' + b.event_type)}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{b.hall?.name ?? t('calendar.hallLabel')}</div>
                  </div>
                  <span className={cn('text-[11px] px-2 py-0.5 rounded-full', statusColor(b.status))}>
                    {t('status.' + b.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? formatDateLong(selected) : ''}
        subtitle={`${selectedBookings.length} {t('bookings.found')}`}
        maxWidth="max-w-md"
        footer={
          <Link
            href="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            {t('calendar.manageInBookings')} <ArrowRight size={14} />
          </Link>
        }
      >
        {selectedBookings.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">{t('calendar.noBookingsDay')}</p>
        ) : (
          <div className="space-y-3">
            {selectedBookings.map((b) => (
              <div key={b.id} className="rounded-xl border border-slate-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium text-slate-800">{b.customer?.full_name ?? t('calendar.customerLabel')}</div>
                  <span className={cn('text-[11px] px-2 py-0.5 rounded-full', statusColor(b.status))}>
                    {t('status.' + b.status)}
                  </span>
                </div>
                {b.customer?.phone && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                    <Phone size={12} /> {b.customer.phone}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} /> {b.start_time} – {b.end_time}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {b.hall?.name ?? t('calendar.hallLabel')}
                  </span>
                </div>
                <div className={cn('inline-block mt-2 text-[11px] px-2 py-0.5 rounded', eventColor(b.event_type))}>
                  {t('event.' + b.event_type)}
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                  <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                    <div className="text-slate-400">{t('calendar.hallRent')}</div>
                    <div className="font-semibold text-slate-800">{formatCurrency(b.total_amount, settings.currency)}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                    <div className="text-slate-400">{t('calendar.advance')}</div>
                    <div className="font-semibold text-emerald-600">{formatCurrency(b.advance_amount, settings.currency)}</div>
                  </div>
                </div>
                {b.notes && <p className="text-xs text-slate-500 mt-2">{b.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
