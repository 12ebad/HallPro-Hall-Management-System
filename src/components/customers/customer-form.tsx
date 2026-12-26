'use client'

import { useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Textarea } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import type { Customer } from '@/lib/types'
import { playBeepSound } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import { useTranslationCtx } from '@/lib/i18n'

export default function CustomerForm({
  open,
  initial,
  onClose,
}: {
  open: boolean
  initial: Customer | null
  onClose: () => void
}) {
  const { addCustomer, updateCustomer } = useHallData()
  const { t } = useTranslationCtx()
  const [fullName, setFullName] = useState(initial?.full_name ?? '')
  const [phone, setPhone] = useState(initial?.phone ?? '')
  const [email, setEmail] = useState(initial?.email ?? '')
  const [address, setAddress] = useState(initial?.address ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setError('')
    if (!fullName.trim()) return setError(t('customer.form.errors.required'))
    const payload = {
      full_name: fullName.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      address: address.trim() || null,
      notes: notes.trim() || null,
    }
    setSaving(true)
    try {
      if (initial) await updateCustomer(initial.id, payload)
      else await addCustomer(payload)
      playBeepSound(loadPreferences().sound)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('customer.form.errors.save'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t('customer.form.editTitle') : t('customer.form.title')}
      subtitle={initial ? t('customer.form.editSubtitle') : t('customer.form.subtitle')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="customer-form" disabled={saving}>
            {saving ? t('common.saving') : initial ? t('common.update') : t('customers.newCustomer')}
          </Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="space-y-4">
        <div>
          <Label>{t('customer.form.fullName')}</Label>
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={t('customer.form.fullNamePlaceholder')} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>{t('customer.form.phone')}</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('customer.form.phonePlaceholder')} />
          </div>
          <div>
            <Label>{t('customer.form.email')}</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('customer.form.emailPlaceholder')} />
          </div>
        </div>
        <div>
          <Label>{t('customer.form.address')}</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t('customer.form.addressPlaceholder')} />
        </div>
        <div>
          <Label>{t('customer.form.notes')}</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('customer.form.notesPlaceholder')} />
        </div>
        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>
    </Modal>
  )
}
