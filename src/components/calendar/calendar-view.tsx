'use client'

import { useMemo } from 'react'
import BookingCalendar from '@/components/dashboard/calendar'
import { useHallData } from '@/lib/store'
import { withBookingRelations } from '@/lib/utils'

export default function CalendarPageView() {
  const { bookings, halls, payments } = useHallData()
  const enriched = useMemo(
    () => withBookingRelations(bookings, halls, payments),
    [bookings, halls, payments]
  )

  return (
    <div className="space-y-4 p-4 md:px-6 md:py-4">
      <BookingCalendar bookings={enriched} />
    </div>
  )
}
