'use client'

import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Clock3,
  ConciergeBell,
  Package,
  Pencil,
  Phone,
  Printer,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import Modal from '@/components/ui/modal'
import { Button } from '@/components/ui/field'
import type { BookingWithRelations } from '@/lib/types'
import { useTranslationCtx } from '@/lib/i18n'
import { bookingAdvancePaid, cn, formatCurrency, formatDate } from '@/lib/utils'

function statusPill(status: string) {
  switch (status) {
    case 'Confirmed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-100'
    case 'Pending':
      return 'bg-amber-50 text-amber-700 border-amber-100'
    case 'Cancelled':
      return 'bg-rose-50 text-rose-600 border-rose-100'
    case 'Completed':
      return 'bg-sky-50 text-sky-700 border-sky-100'
    case 'Booked':
      return 'bg-violet-50 text-violet-700 border-violet-100'
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200'
  }
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-100 py-2.5 last:border-b-0">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F6F7FB] text-[#6D28D9]">
        <Icon size={14} />
      </span>
      <span className="w-28 shrink-0 pt-1 text-xs font-medium text-slate-500">{label}</span>
      <span className="min-w-0 flex-1 break-words pt-1 text-right text-[13px] font-semibold text-slate-800">
        {value}
      </span>
    </div>
  )
}

export default function BookingDetailsModal({
  booking,
  onClose,
  onEdit,
  onDelete,
  onPrint,
  currency = 'PKR',
}: {
  booking: BookingWithRelations | null
  onClose: () => void
  onEdit?: (booking: BookingWithRelations) => void
  onDelete?: (booking: BookingWithRelations) => Promise<void> | void
  onPrint?: (booking: BookingWithRelations) => void
  currency?: string
}) {
  const { t } = useTranslationCtx()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    setConfirmingDelete(false)
    setDeleting(false)
  }, [booking?.id])

  if (!booking) return null

  const total = booking.total_amount
  const advance = bookingAdvancePaid(booking)
  const remaining = Math.max(0, total - advance)
  const isNight = booking.start_time >= '17:00'
  const itemsUsed = `${booking.hall?.name ?? t('calendar.hallLabel')} — ${t('event.' + booking.event_type)}`

  async function handleDelete() {
    if (!onDelete || deleting) return
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    setDeleting(true)
    try {
      await onDelete(booking as BookingWithRelations)
      onClose()
    } catch {
      // The parent reports the error; keep the dialog open so the user can retry.
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal
      open={!!booking}
      onClose={onClose}
      title={t('bookingDetails.title')}
      maxWidth="max-w-md"
      footer={
        <>
          {onEdit && (
            <Button type="button" onClick={() => onEdit(booking)}>
              <Pencil size={15} /> {t('bookingDetails.editBooking')}
            </Button>
          )}
          {onPrint && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => onPrint(booking)}
              className="border-violet-200 text-[#6D28D9] hover:bg-violet-50"
            >
              <Printer size={15} /> {t('bookingDetails.printBill')}
            </Button>
          )}
          {onDelete && (
            <Button
              type="button"
              variant="danger"
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              <Trash2 size={15} />
              {deleting
                ? t('common.deleting')
                : confirmingDelete
                  ? 'Confirm Delete?'
                  : t('bookingDetails.delete')}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div
          className="relative h-40 overflow-hidden rounded-2xl bg-cover bg-center"
          style={{ backgroundImage: "url('/hall-photo.svg')" }}
          role="img"
          aria-label={booking.hall?.name ?? 'Wedding hall'}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1026]/70 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/30 bg-white/90 px-2.5 py-1 text-[10px] font-bold text-slate-700">
              {isNight ? t('bookingDetails.night') : t('bookingDetails.day')}
            </span>
            <span
              className={cn(
                'rounded-full border px-2.5 py-1 text-[10px] font-bold',
                statusPill(booking.status)
              )}
            >
              {t('status.' + booking.status)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EDE9FE] text-sm font-bold text-[#6D28D9]">
            {(booking.customer_name || 'C').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-base font-bold text-slate-900">
              {booking.customer_name || t('calendar.customerLabel')}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Phone size={12} />
              {booking.customer_phone || '—'}
            </div>
          </div>
        </div>

        <div>
          <DetailRow icon={CalendarDays} label={t('bookingDetails.date')} value={formatDate(booking.event_date)} />
          <DetailRow
            icon={Clock3}
            label={t('bookingDetails.time')}
            value={`${booking.start_time} – ${booking.end_time}`}
          />
          <DetailRow
            icon={Users}
            label={t('bookingDetails.persons')}
            value={t('bookingDetails.notRecorded')}
          />
          <DetailRow
            icon={ConciergeBell}
            label={t('bookingDetails.waiters')}
            value={t('bookingDetails.notRecorded')}
          />
          <DetailRow icon={Package} label={t('bookingDetails.itemsUsed')} value={itemsUsed} />
          <DetailRow
            icon={Sparkles}
            label={t('bookingDetails.extraItems')}
            value={booking.notes?.trim() || t('bookingDetails.none')}
          />
        </div>

        <div className="space-y-2.5 rounded-2xl bg-[#F6F7FB] p-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-slate-500">{t('bookingDetails.total')}</span>
            <span className="font-semibold text-slate-800">{formatCurrency(total, currency)}</span>
          </div>
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-slate-500">{t('bookingDetails.paidTotal')}</span>
            <span className="font-semibold text-emerald-600">{formatCurrency(advance, currency)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-sm">
            <span className="font-semibold text-slate-700">{t('bookingDetails.remaining')}</span>
            <span className={cn('font-bold', remaining > 0 ? 'text-rose-600' : 'text-emerald-600')}>
              {formatCurrency(remaining, currency)}
            </span>
          </div>
        </div>
      </div>
    </Modal>
  )
}
