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

  // One pass over bookings instead of four separate .filter() scans.
  const stats: StatItem[] = useMemo(() => {
    let confirmed = 0
    let pending = 0
    let cancelled = 0

    for (const b of bookings) {
      if (b.status === 'Confirmed') confirmed += 1
      else if (b.status === 'Pending') pending += 1
      else if (b.status === 'Cancelled') cancelled += 1
    }

    return [
      { label: 'dashboard.totalBookings', value: bookings.length, trend: 12, icon: 'total' },
      { label: 'dashboard.confirmed', value: confirmed, trend: 4, icon: 'confirmed' },
      { label: 'dashboard.pending', value: pending, trend: 2, icon: 'pending' },
      { label: 'dashboard.cancelled', value: cancelled, trend: -1, icon: 'cancelled' },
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
