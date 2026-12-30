'use client'

import { useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { useHallData } from '@/lib/store'
import type { PricingRule } from '@/lib/types'
import { playBeepSound, todayISO } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import { useTranslationCtx } from '@/lib/i18n'

function isoPlusDays(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

type RuleKind = 'weekend' | 'peak'

export default function PricingRuleForm({
  open,
  initial,
  defaultHallId,
  defaultDayType = 'peak',
  onClose,
}: {
  open: boolean
  initial: PricingRule | null
  defaultHallId?: string
  defaultDayType?: RuleKind
  onClose: () => void
}) {
  const { halls, addPricingRule, updatePricingRule } = useHallData()
  const { t } = useTranslationCtx()
  const toast = useToast()
  const [hallId, setHallId] = useState(initial?.hall_id ?? defaultHallId ?? halls[0]?.id ?? '')
  const [dayType, setDayType] = useState<RuleKind>(
    initial?.day_type === 'peak' ? 'peak' : initial?.day_type === 'weekend' ? 'weekend' : defaultDayType
  )
  const [startDate, setStartDate] = useState(initial?.date_range_start ?? todayISO())
  const [endDate, setEndDate] = useState(initial?.date_range_end ?? isoPlusDays(30))
  const [price, setPrice] = useState(String(initial?.price ?? ''))
  const [isActive, setIsActive] = useState(initial?.is_active ?? true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setError('')
    if (!hallId) return setError(t('pricing.form.errors.hall'))
    if (price.trim() === '') return setError(t('pricing.form.errors.price'))
    const priceValue = Number(price)
    if (!Number.isFinite(priceValue) || priceValue < 0) return setError(t('pricing.form.errors.price'))
    if (dayType === 'peak') {
      if (!startDate || !endDate) return setError(t('pricing.form.errors.dates'))
      if (endDate < startDate) return setError(t('pricing.form.errors.dateOrder'))
    }

    const payload = {
      hall_id: hallId,
      day_type: dayType,
      date_range_start: dayType === 'peak' ? startDate : null,
      date_range_end: dayType === 'peak' ? endDate : null,
      price: priceValue,
      is_active: isActive,
    }

    setSaving(true)
    try {
      if (initial) await updatePricingRule(initial.id, payload)
      else await addPricingRule(payload)
      playBeepSound(loadPreferences().sound)
      toast.success(t('pricing.ruleSaved'))
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('pricing.form.errors.save'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t('pricing.form.editTitle') : t('pricing.form.addTitle')}
      maxWidth="max-w-md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="pricing-rule-form" disabled={saving}>
            {saving ? t('common.saving') : initial ? t('common.update') : t('common.save')}
          </Button>
        </>
      }
    >
      <form id="pricing-rule-form" onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label>{t('pricing.form.hall')}</Label>
          <Select value={hallId} onChange={(e) => setHallId(e.target.value)} disabled={!!initial}>
            {halls.length === 0 && <option value="">—</option>}
            {halls.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label>{t('pricing.form.type')}</Label>
          <Select value={dayType} onChange={(e) => setDayType(e.target.value as RuleKind)}>
            <option value="weekend">{t('pricing.form.weekend')}</option>
            <option value="peak">{t('pricing.form.peak')}</option>
          </Select>
        </div>

        {dayType === 'peak' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>{t('pricing.form.startDate')}</Label>
              <Input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label>{t('pricing.form.endDate')}</Label>
              <Input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        )}

        <div>
          <Label>{t('pricing.form.price')}</Label>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-400"
          />
          {t('pricing.form.active')}
        </label>

        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
