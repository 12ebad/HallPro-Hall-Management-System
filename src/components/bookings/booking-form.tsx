'use client'

import { useMemo, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import {
  BOOKING_STATUSES,
  EVENT_TYPES,
  type Booking,
  type BookingStatus,
  type EventType,
} from '@/lib/types'
import { cn, formatCurrency, playBeepSound, todayISO } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import { calculatePrice } from '@/lib/pricing'
import { loadPrinterSettings, printBookingReceipt } from '@/lib/printer'
import { useTranslationCtx } from '@/lib/i18n'

function timeOfDayBadge(time: string | undefined) {
  if (!time) return null
  const [h, m] = time.split(':').map(Number)
  const minutes = h * 60 + m

  if (minutes >= 5 * 60 && minutes < 12 * 60) {
    return { label: '🌅 Morning', color: 'bg-orange-100 text-orange-700 border-orange-200' }
  }
  if (minutes >= 12 * 60 && minutes < 17 * 60) {
    return { label: '☀️ Day', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' }
  }
  if (minutes >= 17 * 60 && minutes < 20 * 60) {
    return { label: '🌇 Evening', color: 'bg-rose-100 text-rose-700 border-rose-200' }
  }
  return { label: '🌙 Night', color: 'bg-indigo-900 text-white border-indigo-800' }
}

export default function BookingForm({
  open,
  initial,
  onClose,
}: {
  open: boolean
  initial: Booking | null
  onClose: () => void
}) {
  const { halls, bookings, pricing_rules, settings, addBooking, updateBooking } = useHallData()
  const { t } = useTranslationCtx()

  const hallOptions = useMemo(() => {
    const active = halls.filter((h) => h.is_active)
    if (initial && !active.some((h) => h.id === initial.hall_id)) {
      const current = halls.find((h) => h.id === initial.hall_id)
      if (current) return [...active, current]
    }
    return active
  }, [halls, initial])

  const defaultEventDate = initial?.event_date ?? todayISO()
  const defaultHallId = initial?.hall_id ?? hallOptions[0]?.id ?? ''
  const defaultHall = halls.find((h) => h.id === defaultHallId) ?? null
  const initialAutoTotal = !initial && defaultHall ? calculatePrice(defaultHall, defaultEventDate, pricing_rules).total : null

  const [hallId, setHallId] = useState(defaultHallId)
  const [customerName, setCustomerName] = useState(initial?.customer_name ?? '')
  const [customerPhone, setCustomerPhone] = useState(initial?.customer_phone ?? '')
  const [eventType, setEventType] = useState<EventType>(initial?.event_type ?? 'Walima')
  const [eventDate, setEventDate] = useState(defaultEventDate)
  const [startTime, setStartTime] = useState(initial?.start_time ?? '18:00')
  const [endTime, setEndTime] = useState(initial?.end_time ?? '23:00')
  const [status, setStatus] = useState<BookingStatus>(initial?.status ?? 'Confirmed')
  const [total, setTotal] = useState(String(initial?.total_amount ?? initialAutoTotal ?? ''))
  const [advance, setAdvance] = useState(String(initial?.advance_amount ?? '0'))
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const eventOptions = useMemo<EventType[]>(() => {
    const extra = new Set<EventType>()
    if (initial && !EVENT_TYPES.includes(initial.event_type)) extra.add(initial.event_type)
    if (!EVENT_TYPES.includes(eventType)) extra.add(eventType)
    return [...EVENT_TYPES, ...Array.from(extra)]
  }, [initial, eventType])

  const statusOptions = useMemo<BookingStatus[]>(() => {
    if (initial && !BOOKING_STATUSES.includes(initial.status)) {
      return [...BOOKING_STATUSES, initial.status]
    }
    return BOOKING_STATUSES
  }, [initial])

  const startBadge = timeOfDayBadge(startTime)
  const endBadge = timeOfDayBadge(endTime)

  const selectedHall = halls.find((h) => h.id === hallId) ?? null
  const pricing = useMemo(() => {
    if (initial || !selectedHall || !eventDate) return null
    return calculatePrice(selectedHall, eventDate, pricing_rules)
  }, [initial, selectedHall, eventDate, pricing_rules])

  const totalNumber = Number(total)
  const advanceNumber = Number(advance)
  const remaining =
    total.trim() !== '' && advance.trim() !== '' && Number.isFinite(totalNumber) && Number.isFinite(advanceNumber)
      ? totalNumber - advanceNumber
      : 0

  function recalcTotal(nextHallId: string, nextDate: string) {
    if (initial || !nextDate) return
    const hall = halls.find((h) => h.id === nextHallId)
    if (hall) setTotal(String(calculatePrice(hall, nextDate, pricing_rules).total))
  }

  function onDateChange(value: string) {
    setEventDate(value)
    recalcTotal(hallId, value)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setError('')
    const name = customerName.trim()
    const phone = customerPhone.trim()
    if (!name) return setError(t('booking.form.errors.customerName'))
    if (!phone) return setError(t('booking.form.errors.customerPhone'))
    if (!hallId) return setError(t('booking.form.errors.selectHall'))
    if (!eventType) return setError(t('booking.form.eventTypeRequired'))
    if (!eventDate) return setError(t('booking.form.errors.selectDate'))
    if (!startTime || !endTime) return setError(t('booking.form.errors.setTimes'))
    if (endTime <= startTime) return setError(t('booking.form.errors.endAfterStart'))
    if (total.trim() === '') return setError(t('booking.form.totalRequired'))
    if (advance.trim() === '') return setError(t('booking.form.advanceRequired'))
    const totalAmount = Number(total)
    const advanceAmount = Number(advance)
    if (!Number.isFinite(totalAmount) || totalAmount < 0) return setError(t('booking.form.errors.validTotal'))
    if (!Number.isFinite(advanceAmount) || advanceAmount < 0) return setError(t('booking.form.errors.validAdvance'))
    if (advanceAmount > totalAmount) return setError(t('booking.form.errors.advanceTotal'))

    // A hall can only host one active booking per date.
    const conflict = bookings.find(
      (b) =>
        b.id !== initial?.id &&
        b.hall_id === hallId &&
        b.event_date === eventDate &&
        b.status !== 'Cancelled'
    )
    if (conflict) return setError(t('booking.form.errors.hallBooked'))

    setSaving(true)
    try {
      const payload = {
        hall_id: hallId,
        customer_name: name,
        customer_phone: phone,
        event_type: eventType,
        event_date: eventDate,
        start_time: startTime,
        end_time: endTime,
        status,
        total_amount: totalAmount,
        advance_amount: advanceAmount,
        notes: notes.trim() || null,
      }

      if (initial) {
        await updateBooking(initial.id, payload)
      } else {
        const saved = await addBooking(payload)
        const printerSettings = loadPrinterSettings(settings)
        if (printerSettings.autoPrint) {
          printBookingReceipt(
            {
              ...saved,
              hall: selectedHall,
              paid: advanceAmount,
              balance: Math.max(0, totalAmount - advanceAmount),
            },
            printerSettings
          )
        }
      }
      playBeepSound(loadPreferences().sound)
      onClose()
    } catch (err) {
      const code = (err as { code?: string } | null)?.code
      if (code === '23505') {
        setError(t('booking.form.errors.hallBooked'))
      } else {
        setError(err instanceof Error ? err.message : t('booking.form.errors.save'))
      }
    } finally {
      setSaving(false)
    }
  }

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
      <form id="booking-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="booking-customer-name">{t('booking.form.customerName')}</Label>
            <Input
              id="booking-customer-name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t('booking.form.customerNamePlaceholder')}
              required
            />
          </div>
          <div>
            <Label htmlFor="booking-customer-phone">{t('booking.form.customerPhone')}</Label>
            <Input
              id="booking-customer-phone"
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder={t('booking.form.customerPhonePlaceholder')}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="booking-hall">{t('booking.form.hall')}</Label>
            <Select
              id="booking-hall"
              value={hallId}
              onChange={(e) => {
                setHallId(e.target.value)
                recalcTotal(e.target.value, eventDate)
              }}
              required
            >
              {hallOptions.length === 0 && (
                <option value="">{t('booking.form.hallSelectPlaceholder')}</option>
              )}
              {hallOptions.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
            {hallOptions.length === 0 && (
              <p className="mt-1 text-[11px] text-rose-500">{t('booking.form.noHallsHint')}</p>
            )}
          </div>
          <div>
            <Label htmlFor="booking-event-type">{t('booking.form.eventType')}</Label>
            <Select
              id="booking-event-type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventType)}
              required
            >
              {eventOptions.map((et) => (
                <option key={et} value={et}>
                  {t('event.' + et)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="booking-status">{t('booking.form.status')}</Label>
            <Select
              id="booking-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as BookingStatus)}
            >
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {t('status.' + st)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="booking-event-date">{t('booking.form.eventDate')}</Label>
            <Input
              id="booking-event-date"
              type="date"
              value={eventDate}
              onChange={(e) => onDateChange(e.target.value)}
              required
            />
          </div>
          <div className="relative">
            <Label htmlFor="booking-start-time">{t('booking.form.startTime')}</Label>
            <Input
              id="booking-start-time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="pr-12"
              required
            />
            {startBadge && (
              <span
                className={cn(
                  'pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 select-none whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-medium',
                  startBadge.color
                )}
              >
                {startBadge.label}
              </span>
            )}
          </div>
          <div className="relative">
            <Label htmlFor="booking-end-time">{t('booking.form.endTime')}</Label>
            <Input
              id="booking-end-time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="pr-12"
              required
            />
            {endBadge && (
              <span
                className={cn(
                  'pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 select-none whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-medium',
                  endBadge.color
                )}
              >
                {endBadge.label}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="booking-total">{t('booking.form.total')}</Label>
            <Input
              id="booking-total"
              type="number"
              min={0}
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              placeholder="0"
              required
            />
            {selectedHall && !initial && (
              <p className="mt-1 text-[11px] text-slate-400">
                {t('booking.form.hallPrice')} {formatCurrency(selectedHall.price_per_day, settings.currency)}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="booking-advance">{t('booking.form.advance')}</Label>
            <Input
              id="booking-advance"
              type="number"
              min={0}
              value={advance}
              onChange={(e) => setAdvance(e.target.value)}
              placeholder="0"
              required
            />
          </div>
          <div>
            <Label>{t('booking.form.remaining')}</Label>
            <div
              className={cn(
                'flex min-h-[42px] items-center rounded-xl border px-3.5 py-2.5 text-sm font-semibold',
                remaining < 0
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              )}
            >
              {formatCurrency(remaining, settings.currency)}
            </div>
            <p className="mt-1 text-[10px] text-slate-400">{t('booking.form.remainingHint')}</p>
          </div>
        </div>

        {pricing && (
          <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-brand-800">{t('booking.form.priceBreakdown')}</span>
              {pricing.applied !== 'base' && (
                <span className="text-[10px] font-medium text-brand-600">
                  {pricing.applied === 'peak' ? t('booking.form.peakApplied') : t('booking.form.weekendApplied')}
                </span>
              )}
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{t('booking.form.basePrice')}</span>
                <span>{formatCurrency(pricing.basePrice, settings.currency)}</span>
              </div>
              {pricing.applied !== 'base' && (
                <div className="flex justify-between text-slate-600">
                  <span>
                    {pricing.applied === 'weekend' ? t('booking.form.weekendExtra') : t('booking.form.peakExtra')}
                  </span>
                  <span className="font-medium text-amber-700">
                    {pricing.extra >= 0 ? '+' : '−'} {formatCurrency(Math.abs(pricing.extra), settings.currency)}
                  </span>
                </div>
              )}
              <div className="mt-1.5 flex justify-between border-t border-brand-100 pt-1.5 font-semibold text-brand-800">
                <span>{t('booking.form.autoTotal')}</span>
                <span>{formatCurrency(pricing.total, settings.currency)}</span>
              </div>
            </div>
            <p className="mt-2 text-[10px] text-slate-400">{t('booking.form.priceAutoHint')}</p>
          </div>
        )}

        <div>
          <Label htmlFor="booking-notes">{t('booking.form.notes')}</Label>
          <Textarea
            id="booking-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('booking.form.notesPlaceholder')}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
