'use client'

import { useMemo, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { PAYMENT_METHODS, type PaymentMethod } from '@/lib/types'
import { formatCurrency, todayISO } from '@/lib/utils'

export default function PaymentForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { bookings, customers, payments, settings, addPayment } = useHallData()

  const options = useMemo(() => {
    return bookings
      .filter((b) => b.status !== 'Cancelled')
      .map((b) => {
        const customer = customers.find((c) => c.id === b.customer_id)
        const paid = payments.filter((p) => p.booking_id === b.id).reduce((s, p) => s + p.amount, 0)
        return { ...b, customer, paid, balance: b.total_amount - paid }
      })
      .sort((a, b) => a.event_date.localeCompare(b.event_date))
  }, [bookings, customers, payments])

  const [bookingId, setBookingId] = useState(options[0]?.id ?? '')
  const [amount, setAmount] = useState(String(options[0]?.balance ?? ''))
  const [date, setDate] = useState(todayISO())
  const [method, setMethod] = useState<PaymentMethod>('Cash')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function onBookingChange(id: string) {
    setBookingId(id)
    const opt = options.find((o) => o.id === id)
    setAmount(String(opt?.balance ?? ''))
  }

  const selected = options.find((o) => o.id === bookingId)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!bookingId) return setError('Please select a booking.')
    if (!selected) return setError('Please select a booking.')
    if (!amount || Number(amount) <= 0) return setError('Enter a valid amount.')
    const balance = selected.balance ?? 0
    if (balance <= 0) return setError('This booking is already fully paid.')
    if (Number(amount) > balance)
      return setError(`Amount cannot exceed the remaining balance of ${formatCurrency(balance, settings.currency)}.`)
    setSaving(true)
    try {
      await addPayment({
        booking_id: bookingId,
        amount: Number(amount),
        payment_date: date,
        method,
        notes: notes.trim() || null,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the payment.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Payment"
      subtitle="Add a payment against a booking"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="payment-form" disabled={saving}>
            {saving ? 'Saving…' : 'Save Payment'}
          </Button>
        </>
      }
    >
      <form id="payment-form" onSubmit={submit} className="space-y-4">
        <div>
          <Label>Booking</Label>
          <Select value={bookingId} onChange={(e) => onBookingChange(e.target.value)}>
            {options.length === 0 && <option value="">No active bookings</option>}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.customer?.full_name ?? 'Customer'} · {o.event_type} · {o.event_date}
              </option>
            ))}
          </Select>
        </div>

        {selected && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-slate-50 px-2 py-2">
              <div className="text-[11px] text-slate-400">Total</div>
              <div className="text-sm font-semibold text-slate-800">{formatCurrency(selected.total_amount, settings.currency)}</div>
            </div>
            <div className="rounded-lg bg-slate-50 px-2 py-2">
              <div className="text-[11px] text-slate-400">Paid</div>
              <div className="text-sm font-semibold text-emerald-600">{formatCurrency(selected.paid, settings.currency)}</div>
            </div>
            <div className="rounded-lg bg-slate-50 px-2 py-2">
              <div className="text-[11px] text-slate-400">Balance</div>
              <div className="text-sm font-semibold text-rose-600">{formatCurrency(selected.balance, settings.currency)}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              min={0}
              max={selected ? Math.max(0, selected.balance ?? 0) : undefined}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
            />
          </div>
          <div>
            <Label>Payment date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Method</Label>
          <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label>Notes</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes..." />
        </div>

        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
