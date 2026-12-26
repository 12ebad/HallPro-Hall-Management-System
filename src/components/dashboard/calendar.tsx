'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import BookingDetailsModal from '@/components/bookings/booking-details-modal'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import type { BookingWithRelations } from '@/lib/types'
import { cn, formatCurrency, formatDate, formatDateLong } from '@/lib/utils'
import { loadPrinterSettings, printBookingReceipt } from '@/lib/printer'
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

function bookingKind(b: BookingWithRelations): 'night' | 'day' | 'pending' {
  if (b.status === 'Pending') return 'pending'
  if (b.start_time >= '17:00') return 'night'
  return 'day'
}

const pillClass = {
  night: 'bg-[#EDE9FE] text-[#5B21B6]',
  day: 'bg-[#DCFCE7] text-[#15803D]',
  pending: 'bg-[#FFEDD5] text-[#C2410C]',
} as const

export default function BookingCalendar({ bookings }: { bookings: BookingWithRelations[] }) {
  const { settings, deleteBooking } = useHallData()
  const { t } = useTranslationCtx()
  const router = useRouter()
  const toast = useToast()
  const [view, setView] = useState<View>('Month')
  const [cursor, setCursor] = useState<Date>(() => new Date())
  const [selectedKey, setSelectedKey] = useState<string>(() => toKey(new Date()))
  const [detailBooking, setDetailBooking] = useState<BookingWithRelations | null>(null)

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
      if (view === 'Month') {
        const day = d.getDate()
        d.setDate(1)
        d.setMonth(d.getMonth() + dir)
        const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
        d.setDate(Math.min(day, lastDay))
      } else if (view === 'Week') d.setDate(d.getDate() + dir * 7)
      else d.setDate(d.getDate() + dir)
      return d
    })
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      shift(-1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      shift(1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setCursor(new Date())
    }
  }

  const title = useMemo(() => {
    const monthName = (m: number) => MONTHS[m]
    if (view === 'Month') return `${monthName(cursor.getMonth())} ${cursor.getFullYear()}`
    if (view === 'Day') return formatDateLong(cursor)
    const start = startOfWeek(cursor)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return `${monthName(start.getMonth()).slice(0, 3)} ${start.getDate()} – ${monthName(end.getMonth()).slice(0, 3)} ${end.getDate()}, ${end.getFullYear()}`
  }, [cursor, view])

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

  function openDetails(b: BookingWithRelations) {
    setDetailBooking(b)
  }

  function renderPill(b: BookingWithRelations, compact = false) {
    const kind = bookingKind(b)
    const label =
      kind === 'pending'
        ? t('status.Pending')
        : kind === 'night'
          ? t('calendar.nightBooking')
          : t('calendar.dayBooking')
    return (
      <button
        type="button"
        key={b.id}
        onClick={(e) => {
          e.stopPropagation()
          openDetails(b)
        }}
        title={`${b.customer_name || t('calendar.customerLabel')} · ${b.start_time}–${b.end_time}`}
        className={cn(
          'block w-full truncate rounded-md px-1 py-0.5 text-left text-[9px] font-semibold transition hover:brightness-95 sm:px-1.5 sm:text-[10px]',
          pillClass[kind]
        )}
      >
        {compact ? `${label} · ${b.customer_name || t('calendar.customerLabel')}` : label}
      </button>
    )
  }

  async function handleDelete(b: BookingWithRelations) {
    try {
      await deleteBooking(b.id)
      toast.success(t('bookings.deleted'))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('bookings.deleteError'))
      throw err
    }
  }

  function handlePrint(b: BookingWithRelations) {
    const ok = printBookingReceipt(b, loadPrinterSettings(settings))
    if (!ok) toast.error('Could not open print dialog')
  }

  return (
    <div
      className="rounded-2xl border border-white/70 bg-white p-3 shadow-card outline-none sm:p-4 md:p-5"
      tabIndex={0}
      role="region"
      aria-label={t('calendar.ariaCalendar')}
      onKeyDown={handleKeyDown}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#6D28D9]">
            <CalendarDays size={18} />
          </span>
          <h2 className="text-base font-bold text-slate-900">{t('calendar.title')}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl bg-[#F6F7FB] p-1">
            {(['Month', 'Week', 'Day'] as View[]).map((v) => (
              <button
                type="button"
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition sm:rounded-xl sm:px-3 sm:text-xs',
                  view === v ? 'bg-white text-[#6D28D9] shadow-sm' : 'text-slate-500 hover:text-slate-800'
                )}
              >
                {t('calendar.' + v.toLowerCase())}
              </button>
            ))}
          </div>
          <Link
            href="/bookings?new=1"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-[#5B21B6]"
          >
            <Plus size={15} /> {t('calendar.newBooking')}
          </Link>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shift(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-violet-200 hover:text-[#6D28D9]"
            aria-label={t('calendar.previous')}
            title={t('calendar.previous')}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-violet-200 hover:text-[#6D28D9]"
            aria-label={t('calendar.next')}
            title={t('calendar.next')}
          >
            <ChevronRight size={16} />
          </button>
          <h3 className="ml-1 text-sm font-bold text-slate-900">{title}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE9FE] px-2.5 py-1 text-[#5B21B6]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7C3AED]" /> {t('calendar.nightBooking')}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[#15803D]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" /> {t('calendar.dayBooking')}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-2.5 py-1 text-[#C2410C]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" /> {t('status.Pending')}
          </span>
        </div>
      </div>

      {view === 'Month' && (
        <div className="mt-4">
          <div className="mb-1 grid grid-cols-7">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-2 text-center text-[10px] font-semibold text-slate-500 sm:text-[11px]">
                {t('weekdays.' + w)}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {monthCells.map((d) => {
              const key = toKey(d)
              const inMonth = d.getMonth() === cursor.getMonth()
              const dayBookings = byDate.get(key) ?? []
              const isToday = key === todayKey
              const selected = key === selectedKey
              return (
                <div
                  key={key}
                  onClick={() => setSelectedKey(key)}
                  className={cn(
                    'min-h-[76px] cursor-pointer rounded-lg border p-1 text-left align-top transition sm:min-h-[96px] sm:rounded-xl sm:p-1.5',
                    inMonth
                      ? 'border-[#F0F1F6] bg-white hover:border-violet-200 hover:bg-[#FBFAFF]'
                      : 'border-transparent bg-transparent opacity-50',
                    selected && inMonth && 'border-[#C4B5FD] bg-[#FAF8FF]'
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedKey(key)
                      }}
                      title={`${formatDate(d)} — ${dayBookings.length} ${t('calendar.bookingsOnDate')}`}
                      className={cn(
                        'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-violet-300 sm:h-7 sm:w-7 sm:text-xs',
                        selected
                          ? 'bg-[#6D28D9] text-white shadow-sm shadow-violet-600/30'
                          : isToday
                            ? 'text-[#6D28D9]'
                            : 'text-slate-900'
                      )}
                    >
                      {d.getDate()}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {dayBookings.slice(0, 2).map((b) => renderPill(b))}
                    {dayBookings.length > 2 && (
                      <div className="truncate pl-0.5 text-[9px] font-medium text-slate-400 sm:pl-1 sm:text-[10px]">
                        +{dayBookings.length - 2}
                        <span className="hidden sm:inline"> {t('calendar.more')}</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {view === 'Week' && (
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-7">
          {weekDays.map((d) => {
            const key = toKey(d)
            const dayBookings = byDate.get(key) ?? []
            const isToday = key === todayKey
            const selected = key === selectedKey
            return (
              <div key={key} className="min-h-[110px] rounded-xl border border-[#F0F1F6] p-2 sm:min-h-[170px]">
                <button
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  className={cn(
                    'mb-2 flex w-full flex-col items-center rounded-lg px-2 py-1.5 transition',
                    selected
                      ? 'bg-[#6D28D9] text-white'
                      : isToday
                        ? 'bg-[#F1EBFF] text-[#6D28D9]'
                        : 'text-slate-900 hover:bg-[#F6F7FB]'
                  )}
                >
                  <span className="text-[10px] font-semibold uppercase opacity-75">
                    {t('weekdays.' + WEEKDAYS[d.getDay()])}
                  </span>
                  <span className="text-base font-bold">{d.getDate()}</span>
                </button>
                <div className="space-y-1">{dayBookings.map((b) => renderPill(b, true))}</div>
              </div>
            )
          })}
        </div>
      )}

      {view === 'Day' && (
        <div className="mt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-medium text-slate-500">{formatDateLong(cursor)}</div>
            <span className="text-[11px] text-slate-400">
              {(byDate.get(toKey(cursor)) ?? []).length} {t('calendar.bookingsOnDate')}
            </span>
          </div>
          {(byDate.get(toKey(cursor)) ?? []).length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">{t('calendar.noBookingsDay')}</div>
          ) : (
            <div className="space-y-2">
              {(byDate.get(toKey(cursor)) ?? []).map((b) => {
                const kind = bookingKind(b)
                return (
                  <button
                    type="button"
                    key={b.id}
                    onClick={() => openDetails(b)}
                    className="flex w-full items-center gap-3 rounded-xl border border-[#F0F1F6] p-3 text-left transition hover:border-violet-200 hover:bg-[#FBFAFF]"
                  >
                    <div className="w-20 shrink-0 text-[11px] font-semibold text-slate-500 sm:w-24 sm:text-xs">
                      {b.start_time} – {b.end_time}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-800">
                        {b.customer_name || t('calendar.customerLabel')}
                      </div>
                      <div className="truncate text-xs text-slate-400">
                        {b.hall?.name ?? t('calendar.hallLabel')} · {formatCurrency(b.total_amount, settings.currency)}
                      </div>
                    </div>
                    <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', pillClass[kind])}>
                      {kind === 'pending'
                        ? t('status.Pending')
                        : kind === 'night'
                          ? t('calendar.nightBooking')
                          : t('calendar.dayBooking')}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      <BookingDetailsModal
        booking={detailBooking}
        onClose={() => setDetailBooking(null)}
        onEdit={(b) => router.push(`/bookings?edit=${encodeURIComponent(b.id)}`)}
        onDelete={handleDelete}
        onPrint={handlePrint}
        currency={settings.currency}
      />
    </div>
  )
}
