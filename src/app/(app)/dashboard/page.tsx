'use client'

import { useMemo } from 'react'
import dynamic from 'next/dynamic'
import StatsCards, { type StatItem } from '@/components/dashboard/stats-cards'
import UpcomingBookings from '@/components/dashboard/upcoming-bookings'
import DashboardHeader from '@/components/dashboard/dashboard-header'
import { useHallData } from '@/lib/store'
import type { BookingWithRelations } from '@/lib/types'

const BookingCalendar = dynamic(() => import('@/components/dashboard/calendar'), {
  ssr: false,
  loading: () => (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5">
      <div className="h-[360px] animate-pulse rounded-xl bg-slate-100" />
    </div>
  ),
})

export default function DashboardPage() {
  const { bookings, halls, customers, payments } = useHallData()

  const hallById = useMemo(() => new Map(halls.map((h) => [h.id, h])), [halls])
  const customerById = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers])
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
        customer: customerById.get(b.customer_id) ?? null,
        paid,
        balance: b.total_amount - paid,
      }
    })
  }, [bookings, hallById, customerById, paidByBooking])

  const stats: StatItem[] = useMemo(() => {
    const now = new Date()
    const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const previousKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`

    let confirmed = 0
    let pending = 0
    let cancelled = 0
    let currentTotal = 0
    let previousTotal = 0
    let currentConfirmed = 0
    let previousConfirmed = 0
    let currentPending = 0
    let previousPending = 0
    let currentCancelled = 0
    let previousCancelled = 0

    for (const b of bookings) {
      if (b.status === 'Confirmed') confirmed += 1
      else if (b.status === 'Pending') pending += 1
      else if (b.status === 'Cancelled') cancelled += 1

      const month = b.event_date.slice(0, 7)
      if (month === currentKey) {
        currentTotal += 1
        if (b.status === 'Confirmed') currentConfirmed += 1
        else if (b.status === 'Pending') currentPending += 1
        else if (b.status === 'Cancelled') currentCancelled += 1
      } else if (month === previousKey) {
        previousTotal += 1
        if (b.status === 'Confirmed') previousConfirmed += 1
        else if (b.status === 'Pending') previousPending += 1
        else if (b.status === 'Cancelled') previousCancelled += 1
      }
    }

    const trend = (cur: number, prev: number) => {
      if (prev === 0) return cur === 0 ? 0 : 100
      return Math.round(((cur - prev) / prev) * 100)
    }

    return [
      { label: 'dashboard.totalBookings', value: bookings.length, trend: trend(currentTotal, previousTotal), icon: 'total' },
      { label: 'dashboard.confirmed', value: confirmed, trend: trend(currentConfirmed, previousConfirmed), icon: 'confirmed' },
      { label: 'dashboard.pending', value: pending, trend: trend(currentPending, previousPending), icon: 'pending' },
      { label: 'dashboard.cancelled', value: cancelled, trend: trend(currentCancelled, previousCancelled), icon: 'cancelled' },
    ]
  }, [bookings])

  return (
    <div className="p-4 md:p-6 space-y-5">
      <DashboardHeader />

      <StatsCards stats={stats} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <BookingCalendar bookings={enriched} />
        </div>
        <UpcomingBookings bookings={enriched} />
      </div>
    </div>
  )
}
