'use client'

import { useMemo, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { BOOKING_STATUSES, EVENT_TYPES, type Booking, type BookingStatus, type EventType } from '@/lib/types'
import { formatCurrency, todayISO } from '@/lib/utils'

export default function BookingForm({
  open,
  initial,
  onClose,
}: {
  open: boolean
  initial: Booking | null
  onClose: () => void
}) {
  const { customers, halls, bookings, settings, addBooking, updateBooking, addCustomer } = useHallData()

  const hallOptions = useMemo(() => {
    const active = halls.filter((h) => h.is_active)
    if (initial && !active.some((h) => h.id === initial.hall_id)) {
      const current = halls.find((h) => h.id === initial.hall_id)
      if (current) return [...active, current]
    }
    return active
  }, [halls, initial])

  const [customerId, setCustomerId] = useState(initial?.customer_id ?? customers[0]?.id ?? '__new__')
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [hallId, setHallId] = useState(initial?.hall_id ?? hallOptions[0]?.id ?? '')
  const [eventType, setEventType] = useState<EventType>(initial?.event_type ?? 'Wedding')
  const [eventDate, setEventDate] = useState(initial?.event_date ?? todayISO())
  const [startTime, setStartTime] = useState(initial?.start_time ?? '18:00')
  const [endTime, setEndTime] = useState(initial?.end_time ?? '23:00')
  const [status, setStatus] = useState<BookingStatus>(initial?.status ?? 'Pending')
  const [total, setTotal] = useState(String(initial?.total_amount ?? ''))
  const [advance, setAdvance] = useState(String(initial?.advance_amount ?? '0'))
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function onHallChange(id: string) {
    setHallId(id)
    if (!initial) {
      const hall = halls.find((h) => h.id === id)
      if (hall) setTotal(String(hall.price_per_day))
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!hallId) return setError('Please select a hall.')
    if (!eventDate) return setError('Please choose an event date.')
    if (!startTime || !endTime) return setError('Please set the start and end time.')
    if (endTime <= startTime) return setError('End time must be after the start time.')
    if (customerId === '__new__' && !newName.trim()) return setError('Please enter the customer name.')
    if (Number(advance) > Number(total)) return setError('Advance cannot be more than the total amount.')

    const conflict = bookings.find(
      (b) =>
        b.id !== initial?.id &&
        b.hall_id === hallId &&
        b.event_date === eventDate &&
        b.status !== 'Cancelled' &&
        startTime < b.end_time &&
        endTime > b.start_time
    )
    if (conflict) return setError('This hall is already booked during the selected time.')

    setSaving(true)
    try {
      let resolvedCustomerId = customerId
      if (customerId === '__new__') {
        const created = await addCustomer({
          full_name: newName.trim(),
          phone: newPhone.trim() || null,
          email: null,
          address: null,
          notes: null,
        })
        resolvedCustomerId = created.id
      }

      const payload = {
        hall_id: hallId,
        customer_id: resolvedCustomerId,
        event_type: eventType,
        event_date: eventDate,
        start_time: startTime,
        end_time: endTime,
        status,
        total_amount: Number(total) || 0,
        advance_amount: Number(advance) || 0,
        notes: notes.trim() || null,
      }

      if (initial) await updateBooking(initial.id, payload)
      else await addBooking(payload)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the booking.')
    } finally {
      setSaving(false)
    }
  }

  const selectedHall = halls.find((h) => h.id === hallId)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Booking' : 'New Booking'}
      subtitle={initial ? 'Update the booking details' : 'Create a new hall booking'}
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="booking-form" disabled={saving}>
            {saving ? 'Saving…' : initial ? 'Save Changes' : 'Create Booking'}
          </Button>
        </>
      }
    >
      <form id="booking-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Customer</Label>
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
              <option value="__new__">＋ Add new customer...</option>
            </Select>
          </div>
          <div>
            <Label>Hall</Label>
            <Select value={hallId} onChange={(e) => onHallChange(e.target.value)}>
              {hallOptions.length === 0 && <option value="">No active halls available</option>}
              {hallOptions.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} · {formatCurrency(h.price_per_day, settings.currency)}{h.is_active ? '' : ' (inactive)'}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {customerId === '__new__' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
            <div>
              <Label>New customer name</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Ali Raza" />
            </div>
            <div>
              <Label>Phone</Label>
              <Input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+92 3xx xxxxxxx" />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Event type</Label>
            <Select value={eventType} onChange={(e) => setEventType(e.target.value as EventType)}>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={status} onChange={(e) => setStatus(e.target.value as BookingStatus)}>
              {BOOKING_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Label>Event date</Label>
            <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
          </div>
          <div>
            <Label>Start time</Label>
            <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <Label>End time</Label>
            <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Total amount (rent)</Label>
            <Input
              type="number"
              min={0}
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              placeholder="0"
            />
            {selectedHall && !initial && (
              <p className="text-[11px] text-slate-400 mt-1">Hall price: {formatCurrency(selectedHall.price_per_day, settings.currency)}</p>
            )}
          </div>
          <div>
            <Label>Advance paid</Label>
            <Input
              type="number"
              min={0}
              value={advance}
              onChange={(e) => setAdvance(e.target.value)}
              placeholder="0"
            />
          </div>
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
