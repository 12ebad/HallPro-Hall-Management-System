import { Suspense } from 'react'
import BookingsView from '@/components/bookings/bookings-view'

export default function BookingsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-400">Loading bookings...</div>}>
      <BookingsView />
    </Suspense>
  )
}
