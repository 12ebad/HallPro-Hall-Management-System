'use client'

import { useMemo, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { PAYMENT_METHODS, type PaymentMethod } from '@/lib/types'
import { bookingPaidAmount, formatCurrency, playBeepSound, todayISO } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import { useTranslationCtx } from '@/lib/i18n'

export default function PaymentForm({
  open,
  initialBookingId,
  onClose,
}: {
  open: boolean
  initialBookingId?: string | null
  onClose: () => void
}) {
  const { bookings, payments, halls, settings, addPayment } = useHallData()
  const { t } = useTranslationCtx()

  const hallById = useMemo(() => new Map(halls.map((h) => [h.id, h])), [halls])

  const options = useMemo(() => {
    return bookings
      .filter((b) => b.status !== 'Cancelled')
      .map((b) => {
        const paid = bookingPaidAmount(b, payments)
        return { ...b, hall: hallById.get(b.hall_id) ?? null, paid, balance: Math.max(0, b.total_amount - paid) }
      })
      .filter((b) => b.balance > 0)
      .sort((a, b) => a.event_date.localeCompare(b.event_date))
  }, [bookings, payments, hallById])

  const defaultOption = options.find((o) => o.id === initialBookingId) ?? options[0]
  const [bookingId, setBookingId] = useState(defaultOption?.id ?? '')
  const [amount, setAmount] = useState(String(defaultOption?.balance ?? ''))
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
    if (saving) return
    setError('')
    if (!bookingId) return setError(t('payment.form.errors.selectBooking'))
    if (!selected) return setError(t('payment.form.errors.selectBooking'))
    if (!date) return setError(t('payment.form.errors.selectDate'))
    if (amount.trim() === '') return setError(t('payment.form.errors.validAmount'))
    const amountValue = Number(amount)
    if (!Number.isFinite(amountValue) || amountValue <= 0)
      return setError(t('payment.form.errors.validAmount'))
    const balance = selected.balance ?? 0
    if (balance <= 0) return setError(t('payment.form.errors.fullyPaid'))
    if (amountValue > balance)
      return setError(`${t('payment.form.errors.exceedsBalance')} ${formatCurrency(balance, settings.currency)}.`)
    setSaving(true)
    try {
      await addPayment({
        booking_id: bookingId,
        amount: amountValue,
        payment_date: date,
        method,
        notes: notes.trim() || null,
      })
      playBeepSound(loadPreferences().sound)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('payment.form.errors.save'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('payment.form.title')}
      subtitle={t('payment.form.subtitle')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="payment-form" disabled={saving}>
            {saving ? t('common.saving') : t('payments.recordPayment')}
          </Button>
        </>
      }
    >
      <form id="payment-form" onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="payment-booking">{t('payment.form.booking')}</Label>
          <Select
            id="payment-booking"
            value={bookingId}
            onChange={(e) => onBookingChange(e.target.value)}
            required
          >
            {options.length === 0 && <option value="">{t('payment.form.noBookings')}</option>}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.customer_name || t('bookings.customer')} · {o.hall?.name ?? t('calendar.hallLabel')} ·{' '}
                {t('event.' + o.event_type)} · {o.event_date}
              </option>
            ))}
          </Select>
        </div>

        {selected && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-slate-50 px-2 py-2 dark:bg-slate-800">
              <div className="text-[11px] text-slate-400">{t('payment.form.total')}</div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {formatCurrency(selected.total_amount, settings.currency)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 px-2 py-2 dark:bg-slate-800">
              <div className="text-[11px] text-slate-400">{t('payment.form.paid')}</div>
              <div className="text-sm font-semibold text-emerald-600">
                {formatCurrency(selected.paid, settings.currency)}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 px-2 py-2 dark:bg-slate-800">
              <div className="text-[11px] text-slate-400">{t('payment.form.balance')}</div>
              <div className="text-sm font-semibold text-rose-600">
                {formatCurrency(selected.balance, settings.currency)}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="payment-amount">{t('payment.form.amount')}</Label>
            <Input
              id="payment-amount"
              type="number"
              min={0}
              max={selected?.balance}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={t('payment.form.amountPlaceholder')}
              required
            />
          </div>
          <div>
            <Label htmlFor="payment-date">{t('payment.form.date')}</Label>
            <Input
              id="payment-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="payment-method">{t('payment.form.method')}</Label>
          <Select
            id="payment-method"
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {t('method.' + m)}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="payment-notes">{t('payment.form.notes')}</Label>
          <Textarea
            id="payment-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('payment.form.notesPlaceholder')}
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
