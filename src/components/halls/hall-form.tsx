'use client'

import { useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import type { Hall } from '@/lib/types'
import { useTranslationCtx } from '@/lib/i18n'

export default function HallForm({
  open,
  initial,
  onClose,
}: {
  open: boolean
  initial: Hall | null
  onClose: () => void
}) {
  const { addHall, updateHall } = useHallData()
  const { t } = useTranslationCtx()
  const [name, setName] = useState(initial?.name ?? '')
  const [capacity, setCapacity] = useState(String(initial?.capacity ?? ''))
  const [location, setLocation] = useState(initial?.location ?? '')
  const [price, setPrice] = useState(String(initial?.price_per_day ?? ''))
  const [description, setDescription] = useState(initial?.description ?? '')
  const [isActive, setIsActive] = useState(initial?.is_active ?? true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setError('')
    if (!name.trim()) return setError(t('hall.form.errors.nameRequired'))
    if (capacity.trim() === '' || price.trim() === '') {
      return setError(t('hall.form.errors.validNumbers'))
    }
    const capacityValue = Number(capacity)
    const priceValue = Number(price)
    if (
      !Number.isFinite(capacityValue) ||
      capacityValue < 0 ||
      !Number.isFinite(priceValue) ||
      priceValue < 0
    ) {
      return setError(t('hall.form.errors.validNumbers'))
    }
    const payload = {
      name: name.trim(),
      capacity: capacityValue,
      location: location.trim(),
      price_per_day: priceValue,
      description: description.trim() || null,
      is_active: isActive,
    }
    setSaving(true)
    try {
      if (initial) await updateHall(initial.id, payload)
      else await addHall(payload)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('hall.form.errors.save'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t('hall.form.editTitle') : t('hall.form.title')}
      subtitle={initial ? t('hall.form.editSubtitle') : t('hall.form.subtitle')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="hall-form" disabled={saving}>
            {saving ? t('common.saving') : initial ? t('common.update') : t('hall.newHall')}
          </Button>
        </>
      }
    >
      <form id="hall-form" onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label>{t('hall.form.name')}</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('hall.form.namePlaceholder')}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>{t('hall.form.capacity')}</Label>
            <Input
              type="number"
              min={0}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="0"
            />
          </div>
          <div>
            <Label>{t('hall.form.price')}</Label>
            <Input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0"
            />
          </div>
        </div>
        <div>
          <Label>{t('hall.form.location')}</Label>
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={t('hall.form.locationPlaceholder')}
          />
        </div>
        <div>
          <Label>{t('hall.form.description')}</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('hall.form.descriptionPlaceholder')}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-400"
          />
          {t('hall.form.active')}
        </label>
        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
