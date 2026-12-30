'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Plus, Search, Pencil, Trash2, Download, CalendarDays, Eye } from 'lucide-react'
import Modal from '@/components/ui/modal'
import BookingForm from '@/components/bookings/booking-form'
import BookingDetailsModal from '@/components/bookings/booking-details-modal'
import { Button, Input, Select } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import { BOOKING_STATUSES, type Booking, type BookingWithRelations } from '@/lib/types'
import {
  cn,
  downloadCSV,
  eventColor,
  formatCurrency,
  formatDate,
  statusColor,
  withBookingRelations,
} from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'
import { canManageBookings } from '@/lib/permissions'
import { loadPrinterSettings, printBookingReceipt } from '@/lib/printer'

// Only ever render 20 bookings at a time.
const PAGE_SIZE = 20

export default function BookingsView() {
  const params = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const { bookings, halls, payments, settings, deleteBooking, role } = useHallData()
  const canManage = canManageBookings(role)
  const toast = useToast()
  const { t } = useTranslationCtx()

  const [search, setSearch] = useState(params.get('q') ?? '')
  const [statusFilter, setStatusFilter] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(params.get('new') === '1' && canManage)
  const [editing, setEditing] = useState<Booking | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BookingWithRelations | null>(null)
  const [detailBooking, setDetailBooking] = useState<BookingWithRelations | null>(null)
  const [deleting, setDeleting] = useState(false)

  const queryParam = params.get('q')
  const newParam = params.get('new')
  const editParam = params.get('edit')

  useEffect(() => {
    setSearch(queryParam ?? '')
    setPage(1)
  }, [queryParam])

  useEffect(() => {
    if (newParam === '1' && canManage) setFormOpen(true)
  }, [newParam, canManage])

  useEffect(() => {
    if (!editParam || !canManage) return
    const target = bookings.find((b) => b.id === editParam)
    if (target) {
      setEditing(target)
      setFormOpen(true)
    }
  }, [editParam, bookings, canManage])

  const enriched = useMemo<BookingWithRelations[]>(() => {
    return withBookingRelations(bookings, halls, payments)
      .sort((a, b) => (a.event_date + a.start_time).localeCompare(b.event_date + b.start_time))
  }, [bookings, halls, payments])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enriched.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false
      if (dateFrom && b.event_date < dateFrom) return false
      if (dateTo && b.event_date > dateTo) return false
      if (q) {
        const hay = [b.customer_name, b.customer_phone, b.event_type, b.hall?.name]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [enriched, search, statusFilter, dateFrom, dateTo])

  useEffect(() => {
    setPage(1)
  }, [search, statusFilter, dateFrom, dateTo])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  )

  const openNew = useCallback(() => {
    if (!canManage) return
    setEditing(null)
    setFormOpen(true)
  }, [canManage])

  const openEdit = useCallback((b: Booking) => {
    setEditing(b)
    setFormOpen(true)
  }, [])

  const closeForm = useCallback(() => {
    setFormOpen(false)
    setEditing(null)
    if (newParam === '1' || editParam) {
      const next = new URLSearchParams(params.toString())
      next.delete('new')
      next.delete('edit')
      const query = next.toString()
      router.replace(query ? `${pathname}?${query}` : pathname)
    }
  }, [newParam, editParam, params, pathname, router])

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteBooking(deleteTarget.id)
      toast.success(t('bookings.deleted'))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('bookings.deleteError'))
    } finally {
      setDeleting(false)
    }
  }, [deleteTarget, deleting, deleteBooking, toast, t])

  const exportCSV = useCallback(() => {
    const rows: (string | number)[][] = [
      [
        t('payments.date'),
        t('bookings.customer'),
        t('customer.form.phone'),
        t('bookings.eventType'),
        t('bookings.event'),
        t('booking.form.startTime'),
        t('booking.form.endTime'),
        t('bookings.status'),
        t('bookings.total'),
        t('booking.form.advance'),
        ...(canManage ? [t('bookings.balance')] : []),
      ],
      ...filtered.map((b) => [
        b.event_date,
        b.customer_name,
        b.customer_phone,
        b.event_type,
        b.hall?.name ?? '',
        b.start_time,
        b.end_time,
        b.status,
        b.total_amount,
        b.advance_amount,
        ...(canManage ? [b.balance ?? 0] : []),
      ]),
    ]
    downloadCSV('bookings.csv', rows)
  }, [filtered, t, canManage])

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('bookings.title')}</h1>
          <p className="text-sm text-slate-500">{filtered.length} {t('bookings.found')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <Button variant="secondary" onClick={exportCSV}>
            <Download size={15} /> {t('bookings.export')}
          </Button>
          {canManage && (
            <Button onClick={openNew}>
              <Plus size={16} /> {t('bookings.newBooking')}
            </Button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('bookings.searchPlaceholder')}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">{t('common.all')}</option>
            {BOOKING_STATUSES.map((st) => (
              <option key={st} value={st}>
                {t('status.' + st)}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 items-center gap-2 min-[380px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <Input className="px-2 text-xs sm:px-3.5 sm:text-sm" type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} aria-label={t('bookings.from')} />
            <span className="text-center text-slate-400 text-[10px] min-[380px]:text-left sm:text-xs">{t('bookings.to')}</span>
            <Input className="px-2 text-xs sm:px-3.5 sm:text-sm" type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} aria-label={t('bookings.to')} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {pageRows.length === 0 ? (
          <div className="py-16 text-center">
            <CalendarDays className="mx-auto text-slate-300 mb-2" size={36} />
            <p className="text-sm text-slate-400">{t('bookings.noBookings')}</p>
            {canManage && (
              <Button className="mt-3" onClick={openNew}>
                <Plus size={16} /> {t('bookings.addBooking')}
              </Button>
            )}
          </div>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm min-w-[860px]">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-3 font-medium">{t('payments.date')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.customer')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.eventType')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.event')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.time')}</th>
                  <th className="px-4 py-3 font-medium">{t('bookings.total')}</th>
                  {canManage && <th className="px-4 py-3 font-medium">{t('bookings.balance')}</th>}
                  <th className="px-4 py-3 font-medium">{t('bookings.status')}</th>
                  <th className="px-4 py-3 font-medium text-right">{t('bookings.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((b) => (
                  <tr key={b.id} className="border-b border-slate-50 hover:bg-slate-50/60">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">{formatDate(b.event_date)}</td>
                    <td className="px-4 py-3">
                      <div className="whitespace-nowrap font-medium text-slate-800">{b.customer_name || '—'}</div>
                      <div className="whitespace-nowrap text-[11px] text-slate-400">{b.customer_phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('text-[11px] px-2 py-0.5 rounded-full', eventColor(b.event_type))}>
                        {t('event.' + b.event_type)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{b.hall?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">
                      {b.start_time} – {b.end_time}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{formatCurrency(b.total_amount, settings.currency)}</td>
                    {canManage && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={cn('font-medium', (b.balance ?? 0) > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                          {formatCurrency(b.balance ?? 0, settings.currency)}
                        </span>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <span className={cn('text-[11px] px-2 py-0.5 rounded-full', statusColor(b.status))}>
                        {t('status.' + b.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setDetailBooking(b)}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-violet-50 hover:text-[#6D28D9]"
                          aria-label={t('bookingDetails.title')}
                          title={t('bookingDetails.title')}
                        >
                          <Eye size={15} />
                        </button>
                        {canManage && (
                          <>
                            <button
                              onClick={() => openEdit(b)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-violet-50 hover:text-[#6D28D9]"
                              aria-label={t('common.edit')}
                              title={t('common.edit')}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(b)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label={t('common.delete')}
                              title={t('common.delete')}
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden">
            {pageRows.map((b) => (
              <div key={b.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-semibold text-slate-800">
                        {b.customer_name || '—'}
                      </span>
                      <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', statusColor(b.status))}>
                        {t('status.' + b.status)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{b.customer_phone}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => setDetailBooking(b)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500 active:bg-violet-50"
                      aria-label={t('bookingDetails.title')}
                    >
                      <Eye size={15} />
                    </button>
                    {canManage && (
                      <>
                        <button
                          onClick={() => openEdit(b)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500 active:bg-violet-50"
                          aria-label={t('common.edit')}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(b)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-500"
                          aria-label={t('common.delete')}
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl bg-[#F8F9FC] p-3 text-xs">
                  <div>
                    <div className="text-[10px] font-medium text-slate-400">{t('payments.date')}</div>
                    <div className="mt-0.5 font-medium text-slate-700">{formatDate(b.event_date)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400">{t('bookings.event')}</div>
                    <div className="mt-0.5 truncate font-medium text-slate-700">{b.hall?.name ?? '—'}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400">{t('bookings.eventType')}</div>
                    <span className={cn('mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold', eventColor(b.event_type))}>
                      {t('event.' + b.event_type)}
                    </span>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400">{t('bookings.time')}</div>
                    <div className="mt-0.5 font-medium text-slate-700">{b.start_time} – {b.end_time}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400">{t('bookings.total')}</div>
                    <div className="mt-0.5 font-semibold text-slate-800">{formatCurrency(b.total_amount, settings.currency)}</div>
                  </div>
                  {canManage && (
                    <div>
                      <div className="text-[10px] font-medium text-slate-400">{t('bookings.balance')}</div>
                      <div className={cn('mt-0.5 font-semibold', (b.balance ?? 0) > 0 ? 'text-rose-600' : 'text-emerald-600')}>
                        {formatCurrency(b.balance ?? 0, settings.currency)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          </>
        )}

        {filtered.length > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-100 text-sm">
            <span className="text-slate-500">
              {t('bookings.page')} {currentPage} {t('bookings.of')} {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t('bookings.previous')}
              </Button>
              <Button
                variant="secondary"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                {t('bookings.next')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {canManage && formOpen && (
        <BookingForm
          key={editing?.id ?? 'new'}
          open={formOpen}
          initial={editing}
          onClose={closeForm}
        />
      )}

      <BookingDetailsModal
        booking={detailBooking}
        onClose={() => setDetailBooking(null)}
        onEdit={canManage ? (b) => { setDetailBooking(null); openEdit(b) } : undefined}
        onPrint={(b) => {
          const ok = printBookingReceipt(b, loadPrinterSettings(settings))
          if (!ok) toast.error('Could not open print dialog')
        }}
        onDelete={
          canManage
            ? async (b) => {
                try {
                  await deleteBooking(b.id)
                  toast.success(t('bookings.deleted'))
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : t('bookings.deleteError'))
                  throw err
                }
              }
            : undefined
        }
        currency={settings.currency}
      />

      {canManage && (
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={t('bookings.deleteBooking')}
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
          {t('bookings.deleteConfirm')} <span className="font-medium text-slate-800">{deleteTarget?.customer_name || t('bookings.customer')}</span>.
        </p>
      </Modal>
      )}
    </div>
  )
}
