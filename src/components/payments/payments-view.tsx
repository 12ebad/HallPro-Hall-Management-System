'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Trash2, Wallet, TrendingUp, AlertCircle, Clock3 } from 'lucide-react'
import PaymentForm from '@/components/payments/payment-form'
import Modal from '@/components/ui/modal'
import { Button, Input } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import type { Payment } from '@/lib/types'
import {
  bookingPaidAmount,
  cn,
  formatCurrency,
  formatDate,
  withBookingRelations,
} from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'
import { canManagePayments } from '@/lib/permissions'

export default function PaymentsView() {
  const { payments, bookings, halls, settings, deletePayment, role } = useHallData()
  const canManage = canManagePayments(role)
  const toast = useToast()
  const { t } = useTranslationCtx()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [formBookingId, setFormBookingId] = useState<string | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!canManage) return
    if (new URLSearchParams(window.location.search).get('new') === '1') {
      setFormOpen(true)
    }
  }, [canManage])

  const hallById = useMemo(() => new Map(halls.map((h) => [h.id, h])), [halls])
  const bookingById = useMemo(() => new Map(bookings.map((b) => [b.id, b])), [bookings])

  const enriched = useMemo(() => {
    return payments
      .map((p) => {
        const booking = bookingById.get(p.booking_id)
        return { ...p, booking, hall: booking ? hallById.get(booking.hall_id) ?? null : null }
      })
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date))
  }, [payments, bookingById, hallById])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return enriched
    return enriched.filter((p) =>
      [p.booking?.customer_name, p.booking?.customer_phone, p.booking?.event_type, p.method, p.notes]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [enriched, search])

  const enrichedBookings = useMemo(
    () => withBookingRelations(bookings, halls, payments),
    [bookings, halls, payments]
  )

  const pendingBookings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enrichedBookings
      .filter((b) => b.status !== 'Cancelled' && (b.balance ?? 0) > 0)
      .filter((b) => {
        if (!q) return true
        return [b.customer_name, b.customer_phone, b.event_type, b.hall?.name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
      .sort((a, b) => a.event_date.localeCompare(b.event_date))
  }, [enrichedBookings, search])

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'Cancelled'),
    [bookings]
  )
  const billed = activeBookings.reduce((s, b) => s + b.total_amount, 0)
  const collected = activeBookings.reduce((s, b) => s + bookingPaidAmount(b, payments), 0)
  const outstanding = Math.max(0, billed - collected)

  function openPaymentForm(bookingId?: string) {
    setFormBookingId(bookingId ?? null)
    setFormKey((k) => k + 1)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deletePayment(deleteTarget.id)
      toast.success(t('payments.deleted'))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('payments.deleteError'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('payments.title')}</h1>
          <p className="text-sm text-slate-500">{t('payments.subtitle')}</p>
        </div>
        {canManage && (
          <Button className="sm:ml-auto" onClick={() => openPaymentForm()}>
            <Plus size={16} /> {t('payments.recordPayment')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-3.5 sm:block sm:p-4">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-emerald-700 sm:text-xs">
            <TrendingUp size={14} className="shrink-0" /> {t('payments.totalCollected')}
          </div>
          <div className="whitespace-nowrap text-base font-bold text-emerald-900 sm:mt-2 sm:text-2xl">
            {formatCurrency(collected, settings.currency)}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-3.5 sm:block sm:p-4">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-brand-700 sm:text-xs">
            <Wallet size={14} className="shrink-0" /> {t('payments.totalBilled')}
          </div>
          <div className="whitespace-nowrap text-base font-bold text-brand-900 sm:mt-2 sm:text-2xl">
            {formatCurrency(billed, settings.currency)}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-3.5 sm:block sm:p-4">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-rose-700 sm:text-xs">
            <AlertCircle size={14} className="shrink-0" /> {t('payments.outstanding')}
          </div>
          <div className="whitespace-nowrap text-base font-bold text-rose-900 sm:mt-2 sm:text-2xl">
            {formatCurrency(outstanding, settings.currency)}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('payments.searchPlaceholder')}
            className="pl-9"
          />
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white dark:border-amber-500/30 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/60 px-4 py-3 dark:border-amber-500/20 dark:bg-amber-500/10">
          <div className="flex items-center gap-2">
            <Clock3 size={16} className="text-amber-600" />
            <div>
              <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200">{t('payments.pendingTitle')}</h2>
              <p className="text-[11px] text-amber-700/80 dark:text-amber-300/80">{t('payments.pendingSubtitle')}</p>
            </div>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-700 shadow-sm dark:bg-slate-900">
            {pendingBookings.length}
          </span>
        </div>
        {pendingBookings.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">{t('payments.noPending')}</p>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-slate-500 dark:border-slate-700 dark:bg-slate-800/40">
                  <th className="px-4 py-3 font-medium">{t('payments.customer')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.event')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.date')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.total')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.paid')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.remaining')}</th>
                  {canManage && <th className="px-4 py-3 text-right font-medium">{t('bookings.actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {pendingBookings.map((b) => (
                  <tr key={b.id} className="border-b border-slate-50 last:border-b-0 hover:bg-amber-50/30 dark:border-slate-800">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 dark:text-slate-100">{b.customer_name}</div>
                      <div className="text-[11px] text-slate-400">{b.customer_phone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {b.hall?.name ?? t('calendar.hallLabel')}
                      <div className="text-[11px] text-slate-400">{t('event.' + b.event_type)}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                      {formatDate(b.event_date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                      {formatCurrency(b.total_amount, settings.currency)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-emerald-600">
                      {formatCurrency(b.paid ?? 0, settings.currency)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-rose-600">
                      {formatCurrency(b.balance ?? 0, settings.currency)}
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          className="px-3 py-1.5 text-xs"
                          onClick={() => openPaymentForm(b.id)}
                        >
                          <Plus size={14} /> {t('payments.addPayment')}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-amber-100/70 md:hidden dark:divide-slate-800">
            {pendingBookings.map((b) => (
              <div key={b.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-800 dark:text-slate-100">
                      {b.customer_name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{b.customer_phone}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    {t('event.' + b.event_type)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>{b.hall?.name ?? t('calendar.hallLabel')}</span>
                  <span>·</span>
                  <span>{formatDate(b.event_date)}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8F9FC] p-3 text-xs dark:bg-slate-800/50">
                  <div>
                    <div className="text-[10px] text-slate-400">{t('bookings.total')}</div>
                    <div className="mt-0.5 font-semibold text-slate-700 dark:text-slate-200">
                      {formatCurrency(b.total_amount, settings.currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">{t('payments.paid')}</div>
                    <div className="mt-0.5 font-semibold text-emerald-600">
                      {formatCurrency(b.paid ?? 0, settings.currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">{t('payments.remaining')}</div>
                    <div className="mt-0.5 font-semibold text-rose-600">
                      {formatCurrency(b.balance ?? 0, settings.currency)}
                    </div>
                  </div>
                </div>
                {canManage && (
                  <Button
                    type="button"
                    className="w-full py-2 text-xs"
                    onClick={() => openPaymentForm(b.id)}
                  >
                    <Plus size={14} /> {t('payments.addPayment')}
                  </Button>
                )}
              </div>
            ))}
          </div>
          </>
        )}
      </section>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Wallet className="mx-auto mb-2 text-slate-300" size={36} />
            <p className="text-sm text-slate-400">{t('payments.noPayments')}</p>
            {canManage && (
              <Button className="mt-3" onClick={() => openPaymentForm()}>
                <Plus size={16} /> {t('payments.recordPaymentShort')}
              </Button>
            )}
          </div>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-slate-500 dark:border-slate-700 dark:bg-slate-800/40">
                  <th className="px-4 py-3 font-medium">{t('payments.date')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.customer')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.booking')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.method')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.amount')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.notes')}</th>
                  {canManage && <th className="px-4 py-3 text-right font-medium">{t('bookings.actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/60 dark:border-slate-800">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                      {formatDate(p.payment_date)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 dark:text-slate-100">
                        {p.booking?.customer_name || '—'}
                      </div>
                      <div className="text-[11px] text-slate-400">{p.booking?.customer_phone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {p.booking
                        ? `${p.hall?.name ?? t('calendar.hallLabel')} · ${t('event.' + p.booking.event_type)} · ${formatDate(p.booking.event_date)}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                        {t('method.' + p.method)}
                      </span>
                    </td>
                    <td className={cn('whitespace-nowrap px-4 py-3 font-semibold text-emerald-600')}>
                      {formatCurrency(p.amount, settings.currency)}
                    </td>
                    <td className="max-w-[160px] truncate px-4 py-3 text-xs text-slate-400">
                      {p.notes ?? '—'}
                    </td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={t('common.delete')}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {filtered.map((p) => (
              <div key={p.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-800 dark:text-slate-100">
                      {p.booking?.customer_name || '—'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {p.booking?.customer_phone} · {formatDate(p.payment_date)}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="whitespace-nowrap text-sm font-bold text-emerald-600">
                      {formatCurrency(p.amount, settings.currency)}
                    </span>
                    {canManage && (
                      <button
                        onClick={() => setDeleteTarget(p)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-500"
                        aria-label={t('common.delete')}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {p.booking
                    ? `${p.hall?.name ?? t('calendar.hallLabel')} · ${t('event.' + p.booking.event_type)} · ${formatDate(p.booking.event_date)}`
                    : '—'}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {t('method.' + p.method)}
                  </span>
                  {p.notes && (
                    <span className="min-w-0 truncate text-[11px] text-slate-400">{p.notes}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>

      {canManage && formOpen && (
        <PaymentForm
          key={formKey}
          open={formOpen}
          initialBookingId={formBookingId}
          onClose={() => {
            setFormOpen(false)
            setFormBookingId(null)
          }}
        />
      )}

      {canManage && (
        <Modal
          open={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          title={t('payments.deletePayment')}
          maxWidth="max-w-sm"
          footer={
            <>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button variant="danger" disabled={deleting} onClick={confirmDelete}>
                {deleting ? t('common.deleting') : t('common.delete')}
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            {t('payments.deleteConfirm')}{' '}
            <span className="font-medium text-slate-800">
              {formatCurrency(deleteTarget?.amount ?? 0, settings.currency)}
            </span>
            .
          </p>
        </Modal>
      )}
    </div>
  )
}
