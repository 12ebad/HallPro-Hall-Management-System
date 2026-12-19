'use client'

import { useMemo, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { PAYMENT_METHODS, type PaymentMethod } from '@/lib/types'
import { formatCurrency, playBeepSound, todayISO } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import { useTranslationCtx } from '@/lib/i18n'

export default function PaymentForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { bookings, customers, payments, settings, addPayment } = useHallData()
  const { t } = useTranslationCtx()

  const options = useMemo(() => {
    return bookings
      .filter((b) => b.status !== 'Cancelled')
      .map((b) => {
        const customer = customers.find((c) => c.id === b.customer_id)
        const paid = payments.filter((p) => p.booking_id === b.id).reduce((s, p) => s + p.amount, 0)
        return { ...b, customer, paid, balance: b.total_amount - paid }
      })
      .filter((b) => b.balance > 0)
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
    if (!bookingId) return setError(t('payment.form.errors.selectBooking'))
    if (!selected) return setError(t('payment.form.errors.selectBooking'))
    if (!date) return setError(t('payment.form.errors.selectDate'))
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
      <form id="payment-form" onSubmit={submit} className="space-y-4">
        <div>
          <Label>{t('payment.form.booking')}</Label>
          <Select value={bookingId} onChange={(e) => onBookingChange(e.target.value)}>
            {options.length === 0 && <option value="">{t('payment.form.noBookings')}</option>}
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.customer?.full_name ?? t('bookings.customer')} · {t('event.' + o.event_type)} · {o.event_date}
              </option>
            ))}
          </Select>
        </div>

        {selected && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-slate-50 px-2 py-2">
              <div className="text-[11px] text-slate-400">{t('payment.form.total')}</div>
              <div className="text-sm font-semibold text-slate-800">{formatCurrency(selected.total_amount, settings.currency)}</div>
            </div>
            <div className="rounded-lg bg-slate-50 px-2 py-2">
              <div className="text-[11px] text-slate-400">{t('payment.form.paid')}</div>
              <div className="text-sm font-semibold text-emerald-600">{formatCurrency(selected.paid, settings.currency)}</div>
            </div>
            <div className="rounded-lg bg-slate-50 px-2 py-2">
              <div className="text-[11px] text-slate-400">{t('payment.form.balance')}</div>
              <div className="text-sm font-semibold text-rose-600">{formatCurrency(selected.balance, settings.currency)}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>{t('payment.form.amount')}</Label>
              <Input
                type="number"
                min={0}
                max={selected?.balance}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={t('payment.form.amountPlaceholder')}
              />
            </div>
            <div>
              <Label>{t('payment.form.date')}</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
        </div>

        <div>
          <Label>{t('payment.form.method')}</Label>
          <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {t('method.' + m)}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label>{t('payment.form.notes')}</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('payment.form.notesPlaceholder')} />
        </div>

        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
