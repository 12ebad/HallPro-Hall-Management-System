import type { Booking, BookingWithRelations, Hall, Payment } from './types'

export function formatCurrency(amount: number, currency = 'PKR') {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.abs(safe))
  const sign = safe < 0 ? '-' : ''
  return `${sign}${currency} ${formatted}`
}

function parseDate(d: string | Date): Date {
  if (typeof d !== 'string') return d
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T00:00:00') : new Date(d)
}

export function formatDate(d: string | Date | null | undefined) {
  if (!d) return '-'
  const date = parseDate(d)
  if (isNaN(date.getTime())) return String(d)
  return date.toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateLong(d: string | Date | null | undefined) {
  if (!d) return '-'
  const date = parseDate(d)
  if (isNaN(date.getTime())) return String(d)
  return date.toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

export function todayISO() {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`
}

export function statusColor(status: string) {
  switch (status) {
    case 'Confirmed':
      return 'bg-emerald-100 text-emerald-700'
    case 'Pending':
      return 'bg-amber-100 text-amber-700'
    case 'Cancelled':
      return 'bg-rose-100 text-rose-700'
    case 'Completed':
      return 'bg-sky-100 text-sky-700'
    case 'Booked':
      return 'bg-indigo-100 text-indigo-700'
    default:
      return 'bg-slate-100 text-slate-700'
  }
}

export function eventColor(event: string) {
  switch (event) {
    case 'Walima':
    case 'Wedding':
    case 'Reception':
      return 'bg-violet-100 text-violet-700'
    case 'Baraat':
    case 'Engagement':
      return 'bg-rose-100 text-rose-700'
    case 'Birthday':
      return 'bg-pink-100 text-pink-700'
    case 'Meeting':
      return 'bg-amber-100 text-amber-700'
    case 'Conference':
      return 'bg-emerald-100 text-emerald-700'
    case 'Mehndi':
      return 'bg-orange-100 text-orange-700'
    default:
      return 'bg-slate-100 text-slate-700'
  }
}

/**
 * Amount paid against a booking = booking advance + all recorded payments.
 * This is the single source of truth used by Bookings, Dashboard, Payments,
 * Customers and receipts so remaining amounts always match everywhere.
 */
export function bookingPaidAmount(booking: Pick<Booking, 'id' | 'advance_amount'>, payments: Payment[]) {
  const advance = Number.isFinite(booking.advance_amount) ? booking.advance_amount : 0
  const extra = payments
    .filter((p) => p.booking_id === booking.id)
    .reduce((sum, p) => sum + (Number.isFinite(p.amount) ? p.amount : 0), 0)
  return Math.max(0, advance + extra)
}

export function withBookingRelations(
  bookings: Booking[],
  halls: Hall[],
  payments: Payment[]
): BookingWithRelations[] {
  const hallById = new Map(halls.map((h) => [h.id, h]))
  return bookings.map((b) => {
    const paid = bookingPaidAmount(b, payments)
    return {
      ...b,
      hall: hallById.get(b.hall_id) ?? null,
      paid,
      balance: Math.max(0, b.total_amount - paid),
    }
  })
}

export function bookingAdvancePaid(booking: { advance_amount: number; paid?: number; total_amount?: number }) {
  const paidOrAdvance = Math.max(booking.advance_amount ?? 0, booking.paid ?? 0)
  if (typeof booking.total_amount === 'number') {
    return Math.max(0, Math.min(booking.total_amount, paidOrAdvance))
  }
  return Math.max(0, paidOrAdvance)
}

export function bookingPaymentStatus(total: number, advance: number): 'Paid' | 'Partial' | 'Unpaid' {
  const remaining = Math.max(0, total - advance)
  if (remaining === 0 && advance > 0) return 'Paid'
  if (advance > 0) return 'Partial'
  return 'Unpaid'
}

export function downloadCSV(filename: string, rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v ?? '')
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
    return s
  }
  const csv = '\uFEFF' + rows.map((r) => r.map(escape).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export function playBeepSound(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return
  const AudioCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return

  try {
    const ctx = new AudioCtor()
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    oscillator.frequency.value = 800
    gainNode.gain.value = 0.1
    oscillator.onended = () => {
      void ctx.close().catch(() => {})
    }
    oscillator.start()
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
    oscillator.stop(ctx.currentTime + 0.1)
  } catch {
    // Sound is optional — never let audio failures break an action.
  }
}
