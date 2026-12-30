'use client'

import { useMemo } from 'react'
import BookingCalendar from '@/components/dashboard/calendar'
import DashboardHeader from '@/components/dashboard/dashboard-header'
import StatsCards, { type StatItem } from '@/components/dashboard/stats-cards'
import UpcomingBookings from '@/components/dashboard/upcoming-bookings'
import QuickActions from '@/components/dashboard/quick-actions'
import HallStatus from '@/components/dashboard/hall-status'
import { useHallData } from '@/lib/store'
import type { BookingWithRelations } from '@/lib/types'
import { bookingPaidAmount, todayISO, withBookingRelations } from '@/lib/utils'

export default function DashboardPage() {
  const { bookings, halls, payments, expenses, settings } = useHallData()

  const enriched = useMemo<BookingWithRelations[]>(
    () => withBookingRelations(bookings, halls, payments),
    [bookings, halls, payments]
  )

  const totals = useMemo(() => {
    const today = todayISO()
    const active = bookings.filter((b) => b.status !== 'Cancelled')

    const total = active.length
    let todayCount = 0
    let upcoming = 0
    let revenue = 0
    let pendingPayments = 0

    for (const b of bookings) {
      if (b.status === 'Cancelled') continue
      if (b.event_date === today) todayCount += 1
      if (b.event_date > today) upcoming += 1
      const paid = bookingPaidAmount(b, payments)
      revenue += paid
      pendingPayments += Math.max(0, b.total_amount - paid)
    }

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)
    const netProfit = revenue - totalExpenses

    return {
      totalBookings: total,
      todayBookings: todayCount,
      upcomingBookings: upcoming,
      totalRevenue: revenue,
      pendingPayments,
      totalExpenses,
      netProfit,
    }
  }, [bookings, payments, expenses])

  const stats: StatItem[] = useMemo(
    () => [
      { label: 'dashboard.totalBookings', value: totals.totalBookings, trend: 0, icon: 'total' },
      { label: 'dashboard.todayBookings', value: totals.todayBookings, trend: 0, icon: 'today' },
      { label: 'dashboard.upcomingBookings', value: totals.upcomingBookings, trend: 0, icon: 'upcoming' },
      { label: 'dashboard.earnings', value: totals.netProfit, trend: 0, icon: 'profit' },
    ],
    [totals]
  )

  return (
    <div className="space-y-4 p-4 md:px-6 md:py-4">
      <DashboardHeader />
      <StatsCards stats={stats} currency={settings.currency} />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <BookingCalendar bookings={enriched} />
        </div>
        <div className="min-w-0 space-y-4">
          <UpcomingBookings bookings={enriched} currency={settings.currency} />
          <QuickActions />
          <HallStatus />
        </div>
      </div>
    </div>
  )
}
