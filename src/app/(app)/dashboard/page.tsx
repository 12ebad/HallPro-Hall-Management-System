'use client'

import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import StatsCards, { type StatItem, type StatsPeriod } from '@/components/dashboard/stats-cards'
import UpcomingBookings from '@/components/dashboard/upcoming-bookings'
import DashboardHeader from '@/components/dashboard/dashboard-header'
import { useHallData } from '@/lib/store'
import type { BookingWithRelations } from '@/lib/types'

function toISODate(d: Date) {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

function getPeriodRanges(period: StatsPeriod, now: Date) {
  if (period === 'weekly') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    start.setDate(start.getDate() - start.getDay())
    const end = new Date(start)
    end.setDate(end.getDate() + 6)
    const previousStart = new Date(start)
    previousStart.setDate(previousStart.getDate() - 7)
    const previousEnd = new Date(previousStart)
    previousEnd.setDate(previousEnd.getDate() + 6)
    return {
      start: toISODate(start),
      end: toISODate(end),
      previousStart: toISODate(previousStart),
      previousEnd: toISODate(previousEnd),
    }
  }
  if (period === 'yearly') {
    const year = now.getFullYear()
    return {
      start: `${year}-01-01`,
      end: `${year}-12-31`,
      previousStart: `${year - 1}-01-01`,
      previousEnd: `${year - 1}-12-31`,
    }
  }
  const year = now.getFullYear()
  const month = now.getMonth()
  const start = new Date(year, month, 1)
  const end = new Date(year, month + 1, 0)
  const previousStart = new Date(year, month - 1, 1)
  const previousEnd = new Date(year, month, 0)
  return {
    start: toISODate(start),
    end: toISODate(end),
    previousStart: toISODate(previousStart),
    previousEnd: toISODate(previousEnd),
  }
}

const BookingCalendar = dynamic(() => import('@/components/dashboard/calendar'), {
  ssr: false,
  loading: () => (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5">
      <div className="h-[360px] animate-pulse rounded-xl bg-slate-100" />
    </div>
  ),
})

export default function DashboardPage() {
  const { bookings, halls, payments, settings } = useHallData()
  const [period, setPeriod] = useState<StatsPeriod>('monthly')

  const hallById = useMemo(() => new Map(halls.map((h) => [h.id, h])), [halls])
  const paidByBooking = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of payments) {
      map.set(p.booking_id, (map.get(p.booking_id) ?? 0) + p.amount)
    }
    return map
  }, [payments])

  const enriched = useMemo<BookingWithRelations[]>(() => {
    return bookings.map((b) => {
      const paid = paidByBooking.get(b.id) ?? 0
      return {
        ...b,
        hall: hallById.get(b.hall_id) ?? null,
        paid,
        balance: b.total_amount - paid,
      }
    })
  }, [bookings, hallById, paidByBooking])

  const stats: StatItem[] = useMemo(() => {
    const { start, end, previousStart, previousEnd } = getPeriodRanges(period, new Date())

    let total = 0
    let confirmed = 0
    let cancelled = 0
    let previousTotal = 0
    let previousConfirmed = 0
    let previousCancelled = 0

    for (const b of bookings) {
      if (b.event_date >= start && b.event_date <= end) {
        total += 1
        if (b.status === 'Confirmed') confirmed += 1
        else if (b.status === 'Cancelled') cancelled += 1
      } else if (b.event_date >= previousStart && b.event_date <= previousEnd) {
        previousTotal += 1
        if (b.status === 'Confirmed') previousConfirmed += 1
        else if (b.status === 'Cancelled') previousCancelled += 1
      }
    }

    let earnings = 0
    let previousEarnings = 0
    for (const p of payments) {
      if (p.payment_date >= start && p.payment_date <= end) {
        earnings += p.amount
      } else if (p.payment_date >= previousStart && p.payment_date <= previousEnd) {
        previousEarnings += p.amount
      }
    }

    const trend = (cur: number, prev: number) => {
      if (prev === 0) return cur === 0 ? 0 : 100
      return Math.round(((cur - prev) / prev) * 100)
    }

    return [
      { label: 'dashboard.totalBookings', value: total, trend: trend(total, previousTotal), icon: 'total' },
      { label: 'dashboard.confirmed', value: confirmed, trend: trend(confirmed, previousConfirmed), icon: 'confirmed' },
      { label: 'dashboard.earnings', value: earnings, trend: trend(earnings, previousEarnings), icon: 'earnings' },
      { label: 'dashboard.cancelled', value: cancelled, trend: trend(cancelled, previousCancelled), icon: 'cancelled' },
    ]
  }, [bookings, payments, period])

  return (
    <div className="p-4 md:p-6 space-y-5">
      <DashboardHeader />

      <StatsCards stats={stats} currency={settings.currency} period={period} onPeriodChange={setPeriod} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <BookingCalendar bookings={enriched} />
        </div>
        <UpcomingBookings bookings={enriched} />
      </div>
    </div>
  )
}
