'use client'

import { useMemo, useState } from 'react'
import { Plus, Search, Pencil, Trash2, Users, Phone, Mail } from 'lucide-react'
import CustomerForm from '@/components/customers/customer-form'
import Modal from '@/components/ui/modal'
import { Button, Input } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import type { Customer } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'
import { canManageCustomers } from '@/lib/permissions'

export default function CustomersView() {
  const { customers, bookings, settings, deleteCustomer, role } = useHallData()
  const canManage = canManageCustomers(role)
  const toast = useToast()
  const { t } = useTranslationCtx()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)
  const [deleting, setDeleting] = useState(false)

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return customers
      .map((c) => {
        const cb = bookings.filter((b) => b.customer_id === c.id)
        const value = cb.reduce((s, b) => s + b.total_amount, 0)
        return { ...c, bookingCount: cb.length, value }
      })
      .filter((c) => {
        if (!q) return true
        return [c.full_name, c.phone, c.email, c.address].filter(Boolean).join(' ').toLowerCase().includes(q)
      })
      .sort((a, b) => a.full_name.localeCompare(b.full_name))
  }, [customers, bookings, search])

  function openNew() {
    if (!canManage) return
    setEditing(null)
    setFormOpen(true)
  }
  function openEdit(c: Customer) {
    if (!canManage) return
    setEditing(c)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteCustomer(deleteTarget.id)
      toast.success(t('customers.deleted'))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('customers.deleteError'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('customers.title')}</h1>
          <p className="text-sm text-slate-500">{customers.length} {t('customers.customer')}</p>
        </div>
        {canManage && (
          <Button className="sm:ml-auto" onClick={openNew}>
            <Plus size={16} /> {t('customers.newCustomer')}
          </Button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('customers.searchPlaceholder')}
            className="pl-9"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {rows.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="mx-auto text-slate-300 mb-2" size={36} />
            <p className="text-sm text-slate-400">{t('customers.noCustomers')}</p>
            {canManage && (
              <Button className="mt-3" onClick={openNew}>
                <Plus size={16} /> {t('customers.addCustomer')}
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-3 font-medium">{t('customers.customer')}</th>
                  <th className="px-4 py-3 font-medium">{t('customers.contact')}</th>
                  <th className="px-4 py-3 font-medium">{t('customers.address')}</th>
                  <th className="px-4 py-3 font-medium">{t('customers.bookings')}</th>
                  <th className="px-4 py-3 font-medium">{t('customers.totalValue')}</th>
                  {canManage && <th className="px-4 py-3 font-medium text-right">{t('bookings.actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">
                          {c.full_name
                            .split(' ')
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </div>
                        <div className="font-medium text-slate-800">{c.full_name}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-600 flex items-center gap-1.5 text-xs">
                        {c.phone && (
                          <>
                            <Phone size={12} className="text-slate-400" /> {c.phone}
                          </>
                        )}
                      </div>
                      <div className="text-slate-400 flex items-center gap-1.5 text-xs mt-0.5">
                        {c.email && (
                          <>
                            <Mail size={12} /> {c.email}
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs max-w-[180px] truncate">{c.address ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                        {c.bookingCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{formatCurrency(c.value, settings.currency)}</td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(c)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-brand-50 hover:text-brand-600"
                            aria-label={t('common.edit')}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(c)}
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

      {canManage && formOpen && (
        <CustomerForm key={editing?.id ?? 'new'} open={formOpen} initial={editing} onClose={() => setFormOpen(false)} />
      )}

      {canManage && (
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={t('customers.deleteCustomer')}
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
          {t('customers.deleteConfirm')} <span className="font-medium text-slate-800">{deleteTarget?.full_name}</span>.
        </p>
      </Modal>
      )}
    </div>
  )
}
