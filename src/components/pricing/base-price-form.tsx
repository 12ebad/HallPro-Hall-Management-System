'use client'

import { useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import type { Hall } from '@/lib/types'
import { formatCurrency, playBeepSound } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import { useTranslationCtx } from '@/lib/i18n'

export default function BasePriceForm({
  open,
  hall,
  onClose,
}: {
  open: boolean
  hall: Hall | null
  onClose: () => void
}) {
  const { updateHall, settings } = useHallData()
  const { t } = useTranslationCtx()
  const toast = useToast()
  const [price, setPrice] = useState(String(hall?.price_per_day ?? ''))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (!hall) return null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setError('')
    if (price.trim() === '') return setError(t('pricing.form.errors.price'))
    const value = Number(price)
    if (!Number.isFinite(value) || value < 0) return setError(t('pricing.form.errors.price'))
    setSaving(true)
    try {
      await updateHall(hall!.id, { price_per_day: value })
      playBeepSound(loadPreferences().sound)
      toast.success(t('pricing.baseSaved'))
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('pricing.baseError'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('pricing.baseForm.title')}
      subtitle={hall.name}
      maxWidth="max-w-sm"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="base-price-form" disabled={saving}>
            {saving ? t('common.saving') : t('common.update')}
          </Button>
        </>
      }
    >
      <form id="base-price-form" onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label>{t('pricing.form.price')}</Label>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0"
            autoFocus
          />
          <p className="text-[11px] text-slate-400 mt-1.5">{t('pricing.baseForm.hint')}</p>
        </div>
        {hall && (
          <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
            {t('pricing.basePrice')}:{' '}
            <span className="font-semibold text-slate-700">
              {formatCurrency(hall.price_per_day, settings.currency)}
            </span>
          </div>
        )}
        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
