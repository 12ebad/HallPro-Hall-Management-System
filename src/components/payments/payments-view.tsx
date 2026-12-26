'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Trash2, Wallet, TrendingUp, AlertCircle } from 'lucide-react'
import PaymentForm from '@/components/payments/payment-form'
import Modal from '@/components/ui/modal'
import { Button, Input } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import type { Payment } from '@/lib/types'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'
import { canManagePayments } from '@/lib/permissions'

export default function PaymentsView() {
  const { payments, bookings, settings, deletePayment, role } = useHallData()
  const canManage = canManagePayments(role)
  const toast = useToast()
  const { t } = useTranslationCtx()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!canManage) return
    if (new URLSearchParams(window.location.search).get('new') === '1') {
      setFormOpen(true)
    }
  }, [canManage])

  const enriched = useMemo(() => {
    return payments
      .map((p) => {
        const booking = bookings.find((b) => b.id === p.booking_id)
        return { ...p, booking }
      })
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date))
  }, [payments, bookings])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return enriched
    return enriched.filter((p) =>
      [p.booking?.customer_name, p.booking?.event_type, p.method, p.notes]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [enriched, search])

  const collected = payments.reduce((s, p) => s + p.amount, 0)
  const activeBookings = bookings.filter((b) => b.status !== 'Cancelled')
  const billed = activeBookings.reduce((s, b) => s + b.total_amount, 0)
  const collectedForActive = payments
    .filter((p) => activeBookings.some((b) => b.id === p.booking_id))
    .reduce((s, p) => s + p.amount, 0)
  const outstanding = Math.max(0, billed - collectedForActive)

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
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('payments.title')}</h1>
          <p className="text-sm text-slate-500">{t('payments.subtitle')}</p>
        </div>
        {canManage && (
          <Button className="sm:ml-auto" onClick={() => setFormOpen(true)}>
            <Plus size={16} /> {t('payments.recordPayment')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-medium">
            <TrendingUp size={14} /> {t('payments.totalCollected')}
          </div>
          <div className="text-2xl font-bold text-emerald-900 mt-2">{formatCurrency(collected, settings.currency)}</div>
        </div>
        <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
          <div className="flex items-center gap-2 text-brand-700 text-xs font-medium">
            <Wallet size={14} /> {t('payments.totalBilled')}
          </div>
          <div className="text-2xl font-bold text-brand-900 mt-2">{formatCurrency(billed, settings.currency)}</div>
        </div>
        <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
          <div className="flex items-center gap-2 text-rose-700 text-xs font-medium">
            <AlertCircle size={14} /> {t('payments.outstanding')}
          </div>
          <div className="text-2xl font-bold text-rose-900 mt-2">{formatCurrency(outstanding, settings.currency)}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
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

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Wallet className="mx-auto text-slate-300 mb-2" size={36} />
            <p className="text-sm text-slate-400">{t('payments.noPayments')}</p>
            {canManage && (
              <Button className="mt-3" onClick={() => setFormOpen(true)}>
                <Plus size={16} /> {t('payments.recordPaymentShort')}
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-3 font-medium">{t('payments.date')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.customer')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.booking')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.method')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.amount')}</th>
                  <th className="px-4 py-3 font-medium">{t('payments.notes')}</th>
                  {canManage && <th className="px-4 py-3 font-medium text-right">{t('bookings.actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/60">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">{formatDate(p.payment_date)}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{p.booking?.customer_name || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {p.booking ? `${t('event.' + p.booking.event_type)} · ${formatDate(p.booking.event_date)}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {t('method.' + p.method)}
                      </span>
                    </td>
                    <td className={cn('px-4 py-3 font-semibold whitespace-nowrap text-emerald-600')}>
                      {formatCurrency(p.amount, settings.currency)}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs max-w-[160px] truncate">{p.notes ?? '—'}</td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
        )}
      </div>

      {canManage && formOpen && <PaymentForm open={formOpen} onClose={() => setFormOpen(false)} />}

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
            <Button
              variant="danger"
              disabled={deleting}
              onClick={confirmDelete}
            >
              {deleting ? t('common.deleting') : t('common.delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          {t('payments.deleteConfirm')} <span className="font-medium text-slate-800">{formatCurrency(deleteTarget?.amount ?? 0, settings.currency)}</span>.
        </p>
      </Modal>
      )}
    </div>
  )
}
