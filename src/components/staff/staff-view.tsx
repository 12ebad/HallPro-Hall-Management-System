'use client'

import { useMemo, useState } from 'react'
import { Pencil, Plus, Search, Trash2, UserRoundCog } from 'lucide-react'
import Modal from '@/components/ui/modal'
import { Button, Input } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import StaffForm from '@/components/staff/staff-form'
import { useHallData } from '@/lib/store'
import { canManageStaff } from '@/lib/permissions'
import type { StaffMember } from '@/lib/types'
import { cn, formatCurrency } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'

export default function StaffView() {
  const { staff, settings, role, deleteStaff } = useHallData()
  const canManage = canManageStaff(role)
  const toast = useToast()
  const { t } = useTranslationCtx()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<StaffMember | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return staff
      .filter((s) => {
        if (!q) return true
        return [s.name, s.phone, s.role].join(' ').toLowerCase().includes(q)
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [staff, search])

  function openAdd() {
    if (!canManage) return
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(member: StaffMember) {
    if (!canManage) return
    setEditing(member)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteStaff(deleteTarget.id)
      toast.success(t('staff.deleted'))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('staff.errors.save'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('staff.title')}</h1>
          <p className="text-sm text-slate-500">{t('staff.subtitle')}</p>
        </div>
        {canManage && (
          <Button className="sm:ml-auto" onClick={openAdd}>
            <Plus size={16} /> {t('staff.add')}
          </Button>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('staff.searchPlaceholder')}
            className="pl-9"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <UserRoundCog className="mx-auto mb-2 text-slate-300" size={36} />
            <p className="text-sm text-slate-400">{t('staff.noStaff')}</p>
          </div>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-slate-500 dark:border-slate-700 dark:bg-slate-800/40">
                  <th className="px-4 py-3 font-medium">{t('staff.name')}</th>
                  <th className="px-4 py-3 font-medium">{t('staff.phone')}</th>
                  <th className="px-4 py-3 font-medium">{t('staff.role')}</th>
                  <th className="px-4 py-3 font-medium">{t('staff.salary')}</th>
                  <th className="px-4 py-3 font-medium">{t('staff.status')}</th>
                  {canManage && <th className="px-4 py-3 text-right font-medium">{t('bookings.actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-slate-50 last:border-b-0 hover:bg-slate-50/60 dark:border-slate-800 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{s.name}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {t('staff.role.' + s.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                      {formatCurrency(s.monthly_salary, settings.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                          s.is_active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        )}
                      >
                        {s.is_active ? t('staff.active') : t('staff.inactive')}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(s)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-violet-50 hover:text-[#6D28D9]"
                            aria-label={t('common.edit')}
                            title={t('common.edit')}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(s)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={t('common.delete')}
                            title={t('common.delete')}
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
            {filtered.map((s) => (
              <div key={s.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {s.name}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          s.is_active
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        )}
                      >
                        {s.is_active ? t('staff.active') : t('staff.inactive')}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {s.phone || '—'}
                    </div>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => openEdit(s)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500 active:bg-violet-50"
                        aria-label={t('common.edit')}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(s)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-500"
                        aria-label={t('common.delete')}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8F9FC] p-3 text-xs dark:bg-slate-800/50">
                  <div>
                    <div className="text-[10px] text-slate-400">{t('staff.role')}</div>
                    <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {t('staff.role.' + s.role)}
                    </span>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">{t('staff.salary')}</div>
                    <div className="mt-0.5 font-semibold text-slate-700 dark:text-slate-200">
                      {formatCurrency(s.monthly_salary, settings.currency)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>

      {canManage && formOpen && (
        <StaffForm
          key={editing?.id ?? 'new'}
          open={formOpen}
          initial={editing}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
        />
      )}

      {canManage && (
        <Modal
          open={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          title={t('staff.deleteTitle')}
          maxWidth="max-w-sm"
          footer={
            <>
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button variant="danger" disabled={deleting} onClick={() => void confirmDelete()}>
                {deleting ? t('common.deleting') : t('common.delete')}
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t('staff.deleteConfirm')}{' '}
            <span className="font-medium text-slate-800 dark:text-slate-100">{deleteTarget?.name}</span>.
          </p>
        </Modal>
      )}
    </div>
  )
}
