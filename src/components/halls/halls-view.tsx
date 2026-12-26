'use client'

import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Building2, Users, MapPin } from 'lucide-react'
import HallForm from '@/components/halls/hall-form'
import Modal from '@/components/ui/modal'
import { Button } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import type { Hall } from '@/lib/types'
import { cn, formatCurrency } from '@/lib/utils'
import { useTranslationCtx } from '@/lib/i18n'

export default function HallsView() {
  const { halls, bookings, settings, deleteHall } = useHallData()
  const toast = useToast()
  const { t, isUrdu } = useTranslationCtx()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Hall | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Hall | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('new') === '1') {
      setEditing(null)
      setFormOpen(true)
    }
  }, [])

  function openNew() {
    setEditing(null)
    setFormOpen(true)
  }
  function openEdit(h: Hall) {
    setEditing(h)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteHall(deleteTarget.id)
      toast.success(t('hall.deleted'))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('hall.deleteError'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('hall.title')}</h1>
          <p className="text-sm text-slate-500">
            {halls.length} {isUrdu ? t('hall.subtitle').replace('{s}', '') : t('hall.subtitle').replace('{s}', halls.length === 1 ? '' : 's')}
          </p>
        </div>
        <Button className="sm:ml-auto" onClick={openNew}>
          <Plus size={16} /> {t('hall.newHall')}
        </Button>
      </div>

      {halls.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center">
          <Building2 className="mx-auto text-slate-300 mb-2" size={36} />
          <p className="text-sm text-slate-400">{t('hall.noHalls')}</p>
          <Button className="mt-3" onClick={openNew}>
            <Plus size={16} /> {t('hall.addHall')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {halls.map((h) => {
            const count = bookings.filter((b) => b.hall_id === h.id).length
            return (
              <div key={h.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="h-24 bg-gradient-to-br from-brand-500 via-brand-600 to-brand-800 relative">
                  <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white_1px,transparent_1px)] [background-size:16px_16px]" />
                  <div className="absolute top-3 left-3 h-10 w-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center text-white">
                    <Building2 size={20} />
                  </div>
                  <span
                    className={cn(
                      'absolute top-3 right-3 text-[11px] px-2 py-0.5 rounded-full font-medium',
                      h.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    )}
                  >
                    {h.is_active ? t('hall.active') : t('hall.inactive')}
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{h.name}</h3>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEdit(h)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-brand-50 hover:text-brand-600"
                        aria-label={t('hall.form.editTitle')}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(h)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={t('common.delete')}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {h.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{h.description}</p>}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Users size={13} /> {h.capacity} {t('hall.capacity')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} /> {h.location || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                    <div>
                      <div className="text-[11px] text-slate-400">{t('hall.pricePerDay')}</div>
                      <div className="text-sm font-semibold text-brand-700">{formatCurrency(h.price_per_day, settings.currency)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">{t('hall.bookings')}</div>
                      <div className="text-sm font-semibold text-slate-700">{count}</div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {formOpen && <HallForm key={editing?.id ?? 'new'} open={formOpen} initial={editing} onClose={() => setFormOpen(false)} />}

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={t('hall.deleteHall')}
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
          {t('hall.deleteConfirm')} <span className="font-medium text-slate-800">{deleteTarget?.name}</span>.
        </p>
      </Modal>
    </div>
  )
}
