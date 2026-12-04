'use client'

import { useMemo, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { BOOKING_STATUSES, EVENT_TYPES, type Booking, type BookingStatus, type EventType } from '@/lib/types'
import { formatCurrency, todayISO } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'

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
  const { t } = useTranslationCtx()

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
    if (!hallId) return setError(t('booking.form.errors.selectHall'))
    if (!eventDate) return setError(t('booking.form.errors.selectDate'))
    if (!startTime || !endTime) return setError(t('booking.form.errors.setTimes'))
    if (endTime <= startTime) return setError(t('booking.form.errors.endAfterStart'))
    if (customerId === '__new__' && !newName.trim()) return setError(t('booking.form.errors.customerName'))
    if (Number(advance) > Number(total)) return setError(t('booking.form.errors.advanceTotal'))

    const conflict = bookings.find(
      (b) =>
        b.id !== initial?.id &&
        b.hall_id === hallId &&
        b.event_date === eventDate &&
        b.status !== 'Cancelled' &&
        startTime < b.end_time &&
        endTime > b.start_time
    )
    if (conflict) return setError(t('booking.form.errors.hallBooked'))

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
      playBeepSound()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('booking.form.errors.save'))
    } finally {
      setSaving(false)
    }
  }

  function playBeepSound() {
    if (typeof window === 'undefined') return
    const ctx = new window.AudioContext()
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    oscillator.frequency.value = 800
    gainNode.gain.value = 0.1
    oscillator.start()
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
    oscillator.stop(ctx.currentTime + 0.1)
  }

  const selectedHall = halls.find((h) => h.id === hallId)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t('booking.form.editTitle') : t('booking.form.title')}
      subtitle={initial ? t('booking.form.editSubtitle') : t('booking.form.subtitle')}
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="booking-form" disabled={saving}>
            {saving ? t('common.saving') : initial ? t('booking.form.saveChanges') : t('booking.form.save')}
          </Button>
        </>
      }
    >
      <form id="booking-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>{t('booking.form.customer')}</Label>
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
              <option value="__new__">＋ {t('booking.form.addCustomer')}</option>
            </Select>
          </div>
          <div>
            <Label>{t('booking.form.hall')}</Label>
            <Select value={hallId} onChange={(e) => onHallChange(e.target.value)}>
              {hallOptions.length === 0 && <option value="">{t('booking.form.hallSelectPlaceholder')}</option>}
              {hallOptions.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} · {formatCurrency(h.price_per_day, settings.currency)}{h.is_active ? '' : ' (' + t('hall.inactive') + ')'}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {customerId === '__new__' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
            <div>
              <Label>{t('booking.form.newCustomer')}</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t('booking.form.newCustomerPlaceholder')} />
            </div>
            <div>
              <Label>{t('booking.form.phone')}</Label>
              <Input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder={t('booking.form.phonePlaceholder')} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>{t('booking.form.eventType')}</Label>
              <Select value={eventType} onChange={(e) => setEventType(e.target.value as EventType)}>
                {EVENT_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {t('event.' + et)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>{t('booking.form.status')}</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as BookingStatus)}>
                {BOOKING_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t('status.' + st)}
                  </option>
                ))}
              </Select>
            </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>{t('booking.form.eventDate')}</Label>
              <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            </div>
            <div>
              <Label>{t('booking.form.startTime')}</Label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div>
              <Label>{t('booking.form.endTime')}</Label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>{t('booking.form.total')}</Label>
              <Input
                type="number"
                min={0}
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                placeholder="0"
              />
              {selectedHall && !initial && (
                <p className="text-[11px] text-slate-400 mt-1">{t('booking.form.hallPrice')} {formatCurrency(selectedHall.price_per_day, settings.currency)}</p>
              )}
            </div>
            <div>
              <Label>{t('booking.form.advance')}</Label>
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
          <Label>{t('booking.form.notes')}</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('booking.form.notesPlaceholder')} />
        </div>

        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
