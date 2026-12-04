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
    setError('')
    if (!name.trim()) return setError('Hall name is required.')
    const payload = {
      name: name.trim(),
      capacity: Number(capacity) || 0,
      location: location.trim(),
      price_per_day: Number(price) || 0,
      description: description.trim() || null,
      is_active: isActive,
    }
    setSaving(true)
    try {
      if (initial) await updateHall(initial.id, payload)
      else await addHall(payload)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the hall.')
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
            Cancel
          </Button>
          <Button type="submit" form="hall-form" disabled={saving}>
            {saving ? t('common.saving') : initial ? t('common.update') : t('hall.newHall')}
          </Button>
        </>
      }
    >
      <form id="hall-form" onSubmit={submit} className="space-y-4">
        <div>
          <Label>Hall name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grand Ballroom" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Capacity</Label>
            <Input type="number" min={0} value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="0" />
          </div>
          <div>
            <Label>Price per day (rent)</Label>
            <Input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" />
          </div>
        </div>
        <div>
          <Label>Location</Label>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Ground Floor, Main Wing" />
        </div>
        <div>
          <Label>Description</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-400"
          />
          Active (available for booking)
        </label>
        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
