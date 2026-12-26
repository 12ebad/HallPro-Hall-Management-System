'use client'

import { useMemo, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { BOOKING_STATUSES, EVENT_TYPES, type Booking, type BookingStatus, type EventType } from '@/lib/types'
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
  const [eventType, setEventType] = useState<EventType>(initial?.event_type ?? 'Wedding')
  const [eventDate, setEventDate] = useState(defaultEventDate)
  const [startTime, setStartTime] = useState(initial?.start_time ?? '18:00')
  const [endTime, setEndTime] = useState(initial?.end_time ?? '23:00')
  const [status, setStatus] = useState<BookingStatus>(initial?.status ?? 'Pending')
  const [total, setTotal] = useState(String(initial?.total_amount ?? initialAutoTotal ?? ''))
  const [advance, setAdvance] = useState(String(initial?.advance_amount ?? '0'))
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const startBadge = timeOfDayBadge(startTime)
  const endBadge = timeOfDayBadge(endTime)

  const selectedHall = halls.find((h) => h.id === hallId) ?? null
  const pricing = useMemo(() => {
    if (initial || !selectedHall || !eventDate) return null
    return calculatePrice(selectedHall, eventDate, pricing_rules)
  }, [initial, selectedHall, eventDate, pricing_rules])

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
    if (!eventDate) return setError(t('booking.form.errors.selectDate'))
    if (!startTime || !endTime) return setError(t('booking.form.errors.setTimes'))
    if (endTime <= startTime) return setError(t('booking.form.errors.endAfterStart'))
    const totalAmount = Number(total)
    const advanceAmount = Number(advance)
    if (!Number.isFinite(totalAmount) || totalAmount < 0) return setError(t('booking.form.errors.validTotal'))
    if (!Number.isFinite(advanceAmount) || advanceAmount < 0) return setError(t('booking.form.errors.validAdvance'))
    if (advanceAmount > totalAmount) return setError(t('booking.form.errors.advanceTotal'))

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
            { ...saved, hall: selectedHall, paid: 0, balance: saved.total_amount },
            printerSettings
          )
        }
      }
      playBeepSound(loadPreferences().sound)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('booking.form.errors.save'))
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
      <form id="booking-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>{t('booking.form.customerName')}</Label>
            <Input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t('booking.form.customerNamePlaceholder')}
            />
          </div>
          <div>
            <Label>{t('booking.form.customerPhone')}</Label>
            <Input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder={t('booking.form.customerPhonePlaceholder')}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>{t('booking.form.hall')}</Label>
              <Select
                value={hallId}
                onChange={(e) => {
                  setHallId(e.target.value)
                  recalcTotal(e.target.value, eventDate)
                }}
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
                <p className="text-[11px] text-rose-500 mt-1">{t('booking.form.noHallsHint')}</p>
              )}
            </div>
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
              <Input type="date" value={eventDate} onChange={(e) => onDateChange(e.target.value)} />
            </div>
            <div className="relative">
              <Label>{t('booking.form.startTime')}</Label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="pr-12" />
              {startBadge && (
                <span
                  className={cn(
                    'absolute right-3 top-1/2 -translate-y-1/2 z-10 text-[10px] font-medium border rounded-full px-2.5 py-0.5 whitespace-nowrap select-none pointer-events-none',
                    startBadge.color
                  )}
                >
                  {startBadge.label}
                </span>
              )}
            </div>
            <div className="relative">
              <Label>{t('booking.form.endTime')}</Label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="pr-12" />
              {endBadge && (
                <span
                  className={cn(
                    'absolute right-3 top-1/2 -translate-y-1/2 z-10 text-[10px] font-medium border rounded-full px-2.5 py-0.5 whitespace-nowrap select-none pointer-events-none',
                    endBadge.color
                  )}
                >
                  {endBadge.label}
                </span>
              )}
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

        {pricing && (
          <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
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
              <div className="flex justify-between border-t border-brand-100 pt-1.5 mt-1.5 font-semibold text-brand-800">
                <span>{t('booking.form.autoTotal')}</span>
                <span>{formatCurrency(pricing.total, settings.currency)}</span>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-2">{t('booking.form.priceAutoHint')}</p>
          </div>
        )}

        <div>
          <Label>{t('booking.form.notes')}</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('booking.form.notesPlaceholder')} />
        </div>

        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
