'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, BarChart3, TrendingUp, CalendarDays, Wallet } from 'lucide-react'
import { Button, Input, Label } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { cn, downloadCSV, eventColor, formatCurrency, formatDate, statusColor } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function lastOfMonth() {
  const d = new Date()
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0)
  return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`
}

export default function ReportsView() {
  const { bookings, payments, customers, halls, settings } = useHallData()
  const { t } = useTranslationCtx()
  const [from, setFrom] = useState(firstOfMonth())
  const [to, setTo] = useState(lastOfMonth())

  const rangeBookings = useMemo(
    () => bookings.filter((b) => b.event_date >= from && b.event_date <= to),
    [bookings, from, to]
  )
  const rangePayments = useMemo(
    () => payments.filter((p) => p.payment_date >= from && p.payment_date <= to),
    [payments, from, to]
  )

  const confirmed = rangeBookings.filter((b) => b.status === 'Confirmed').length
  const pending = rangeBookings.filter((b) => b.status === 'Pending').length
  const cancelled = rangeBookings.filter((b) => b.status === 'Cancelled').length
  const revenue = rangePayments.reduce((s, p) => s + p.amount, 0)
  const billed = rangeBookings.filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + b.total_amount, 0)

  const byEvent = useMemo(() => {
    const map = new Map<string, { count: number; amount: number }>()
    for (const b of rangeBookings) {
      const cur = map.get(b.event_type) ?? { count: 0, amount: 0 }
      cur.count += 1
      cur.amount += b.total_amount
      map.set(b.event_type, cur)
    }
    return [...map.entries()].sort((a, b) => b[1].count - a[1].count)
  }, [rangeBookings])

  const byHall = useMemo(() => {
    return halls
      .map((h) => {
        const hb = rangeBookings.filter((b) => b.hall_id === h.id)
        return { hall: h, count: hb.length, amount: hb.reduce((s, b) => s + b.total_amount, 0) }
      })
      .sort((a, b) => b.count - a.count)
  }, [halls, rangeBookings])

  const maxEvent = Math.max(1, ...byEvent.map(([, v]) => v.count))

  function exportCSV() {
    const rows: (string | number)[][] = [
      ['Date', 'Customer', 'Event', 'Hall', 'Status', 'Total', 'Advance'],
      ...rangeBookings
        .slice()
        .sort((a, b) => a.event_date.localeCompare(b.event_date))
        .map((b) => [
          b.event_date,
          customers.find((c) => c.id === b.customer_id)?.full_name ?? '',
          b.event_type,
          halls.find((h) => h.id === b.hall_id)?.name ?? '',
          b.status,
          b.total_amount,
          b.advance_amount,
        ]),
    ]
    downloadCSV(`report-${from}-to-${to}.csv`, rows)
  }

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('reports.title')}</h1>
          <p className="text-sm text-slate-500">{t('reports.subtitle')}</p>
        </div>
        <Button className="sm:ml-auto" variant="secondary" onClick={exportCSV}>
          <Download size={15} /> {t('reports.exportCsv')}
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div>
            <Label>{t('reports.from')}</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label>{t('reports.to')}</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="text-xs text-slate-400 sm:pb-2">{rangeBookings.length} {t('reports.bookingsInRange')}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs">
            <CalendarDays size={14} /> {t('reports.bookings')}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{rangeBookings.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {confirmed} {t('reports.confirmed')} · {pending} {t('reports.pending')} · {cancelled} {t('reports.cancelled')}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-emerald-700 text-xs">
            <TrendingUp size={14} /> {t('payments.totalCollected')}
          </div>
          <div className="text-2xl font-bold text-emerald-900 mt-2">{formatCurrency(revenue, settings.currency)}</div>
        </div>
        <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
          <div className="flex items-center gap-2 text-brand-700 text-xs">
            <Wallet size={14} /> {t('payments.totalBilled')}
          </div>
          <div className="text-2xl font-bold text-brand-900 mt-2">{formatCurrency(billed, settings.currency)}</div>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-amber-700 text-xs">
            <BarChart3 size={14} /> {t('payments.outstanding')}
          </div>
          <div className="text-2xl font-bold text-amber-900 mt-2">{formatCurrency(Math.max(0, billed - revenue), settings.currency)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">{t('reports.bookingsByEvent')}</h2>
          {byEvent.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">{t('reports.noBookingsRange')}</p>
          ) : (
            <div className="space-y-3">
              {byEvent.map(([event, v]) => (
                <div key={event}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className={cn('px-2 py-0.5 rounded-full', eventColor(event))}>
                      {t('event.' + event)}
                    </span>
                    <span className="text-slate-500">
                      {v.count} · {formatCurrency(v.amount, settings.currency)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-brand-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${(v.count / maxEvent) * 100}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">{t('reports.hallPerformance')}</h2>
          <div className="space-y-2">
            {byHall.map(({ hall, count, amount }) => (
              <div key={hall.id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                <div>
                  <div className="text-sm font-medium text-slate-800">{hall.name}</div>
                  <div className="text-[11px] text-slate-400">{count} {t('reports.bookings')}</div>
                </div>
                <div className="text-sm font-semibold text-brand-700">{formatCurrency(amount, settings.currency)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">{t('reports.bookingsInRangeTitle')}</h2>
        </div>
        {rangeBookings.length === 0 ? (
          <p className="text-sm text-slate-400 py-10 text-center">{t('reports.noBookingsRange')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-3 font-medium">{t('payments.date')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.customer')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.eventType')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.event')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.total')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.status')}</th>
                </tr>
              </thead>
              <tbody>
                {rangeBookings
                  .slice()
                  .sort((a, b) => a.event_date.localeCompare(b.event_date))
                  .map((b) => (
                    <tr key={b.id} className="border-b border-slate-50">
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{formatDate(b.event_date)}</td>
                      <td className="px-4 py-3 text-slate-800">
                        {customers.find((c) => c.id === b.customer_id)?.full_name ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('text-[11px] px-2 py-0.5 rounded-full', eventColor(b.event_type))}>
                          {t('event.' + b.event_type)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{halls.find((h) => h.id === b.hall_id)?.name ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{formatCurrency(b.total_amount, settings.currency)}</td>
                      <td className="px-4 py-3">
                        <span className={cn('text-[11px] px-2 py-0.5 rounded-full', statusColor(b.status))}>
                          {t('status.' + b.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
