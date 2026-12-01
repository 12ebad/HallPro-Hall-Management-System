'use client'

import { useMemo } from 'react'
import StatsCards, { type StatItem } from '@/components/dashboard/stats-cards'
import BookingCalendar from '@/components/dashboard/calendar'
import UpcomingBookings from '@/components/dashboard/upcoming-bookings'
import DashboardHeader from '@/components/dashboard/dashboard-header'
import { useHallData } from '@/lib/store'
import type { BookingWithRelations } from '@/lib/types'

export default function DashboardPage() {
  const { bookings, halls, customers, payments } = useHallData()

  const enriched = useMemo<BookingWithRelations[]>(() => {
    return bookings.map((b) => {
      const hall = halls.find((h) => h.id === b.hall_id) ?? null
      const customer = customers.find((c) => c.id === b.customer_id) ?? null
      const paid = payments.filter((p) => p.booking_id === b.id).reduce((s, p) => s + p.amount, 0)
      return { ...b, hall, customer, paid, balance: b.total_amount - paid }
    })
  }, [bookings, halls, customers, payments])

  const stats: StatItem[] = useMemo(() => {
    const total = bookings.length
    const confirmed = bookings.filter((b) => b.status === 'Confirmed').length
    const pending = bookings.filter((b) => b.status === 'Pending').length
    const cancelled = bookings.filter((b) => b.status === 'Cancelled').length
    return [
      { label: 'Total Bookings', value: total, trend: 12, icon: 'total' },
      { label: 'Confirmed', value: confirmed, trend: 4, icon: 'confirmed' },
      { label: 'Pending', value: pending, trend: 2, icon: 'pending' },
      { label: 'Cancelled', value: cancelled, trend: -1, icon: 'cancelled' },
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
