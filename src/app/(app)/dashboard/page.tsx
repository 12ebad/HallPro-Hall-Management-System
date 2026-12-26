'use client'

import { useMemo } from 'react'
import BookingCalendar from '@/components/dashboard/calendar'
import StatsCards, { type StatItem } from '@/components/dashboard/stats-cards'
import UpcomingBookings from '@/components/dashboard/upcoming-bookings'
import QuickActions from '@/components/dashboard/quick-actions'
import HallStatus from '@/components/dashboard/hall-status'
import { useHallData } from '@/lib/store'
import type { BookingWithRelations } from '@/lib/types'
import { todayISO } from '@/lib/utils'

function toISODate(d: Date) {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export default function DashboardPage() {
  const { bookings, halls, payments, settings } = useHallData()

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
    const now = new Date()
    const today = todayISO()
    const yesterdayDate = new Date(now)
    yesterdayDate.setDate(yesterdayDate.getDate() - 1)
    const yesterday = toISODate(yesterdayDate)

    let total = 0
    let todayCount = 0
    let yesterdayCount = 0
    let upcoming = 0

    for (const b of bookings) {
      if (b.status === 'Cancelled') continue
      total += 1
      if (b.event_date === today) todayCount += 1
      if (b.event_date === yesterday) yesterdayCount += 1
      if (b.event_date > today) upcoming += 1
    }

    let revenue = 0
    for (const p of payments) {
      revenue += p.amount
    }

    const trend = (cur: number, prev: number) => {
      if (prev === 0) return cur === 0 ? 0 : 100
      return Math.round(((cur - prev) / prev) * 100)
    }

    return [
      { label: 'dashboard.totalBookings', value: total, trend: 0, icon: 'total' },
      { label: 'dashboard.todayBookings', value: todayCount, trend: trend(todayCount, yesterdayCount), icon: 'today' },
      { label: 'dashboard.upcomingBookings', value: upcoming, trend: 0, icon: 'upcoming' },
      { label: 'dashboard.totalRevenue', value: revenue, trend: 0, icon: 'revenue' },
    ]
  }, [bookings, payments])

  return (
    <div className="space-y-2 p-2 md:px-4 md:py-2">
      <StatsCards stats={stats} currency={settings.currency} />

      <div className="grid grid-cols-1 items-start gap-2 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <BookingCalendar bookings={enriched} />
        </div>
        <div className="min-w-0 space-y-2">
          <UpcomingBookings bookings={enriched} />
          <QuickActions />
          <HallStatus />
        </div>
      </div>
    </div>
  )
}
