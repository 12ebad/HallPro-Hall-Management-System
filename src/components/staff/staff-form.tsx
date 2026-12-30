'use client'

import { useEffect, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { STAFF_ROLES, type StaffMember, type StaffRole } from '@/lib/types'
import { playBeepSound } from '@/lib/utils'
import { loadPreferences } from '@/lib/preferences'
import { useTranslationCtx } from '@/lib/i18n'

export default function StaffForm({
  open,
  initial,
  onClose,
}: {
  open: boolean
  initial: StaffMember | null
  onClose: () => void
}) {
  const { addStaff, updateStaff } = useHallData()
  const { t } = useTranslationCtx()
  const [name, setName] = useState(initial?.name ?? '')
  const [phone, setPhone] = useState(initial?.phone ?? '')
  const [role, setRole] = useState<StaffRole>(initial?.role ?? 'Waiter')
  const [salary, setSalary] = useState(initial ? String(initial.monthly_salary) : '')
  const [active, setActive] = useState(initial?.is_active ?? true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setName(initial?.name ?? '')
      setPhone(initial?.phone ?? '')
      setRole(initial?.role ?? 'Waiter')
      setSalary(initial ? String(initial.monthly_salary) : '')
      setActive(initial?.is_active ?? true)
      setError('')
      setSaving(false)
    }
  }, [open, initial])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setError('')
    if (!name.trim()) return setError(t('staff.errors.name'))
    if (!phone.trim()) return setError(t('staff.errors.phone'))
    if (!STAFF_ROLES.includes(role)) return setError(t('staff.errors.role'))
    if (salary.trim() === '') return setError(t('staff.errors.salary'))
    const salaryValue = Number(salary)
    if (!Number.isFinite(salaryValue) || salaryValue < 0) return setError(t('staff.errors.salary'))
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        role,
        monthly_salary: Math.round(salaryValue),
        is_active: active,
      }
      if (initial) await updateStaff(initial.id, payload)
      else await addStaff(payload)
      playBeepSound(loadPreferences().sound)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('staff.errors.save'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t('staff.editTitle') : t('staff.newTitle')}
      subtitle={t('staff.subtitle')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="staff-form" disabled={saving}>
            {saving ? t('common.saving') : initial ? t('booking.form.saveChanges') : t('staff.add')}
          </Button>
        </>
      }
    >
      <form id="staff-form" onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="staff-name">{t('staff.name')}</Label>
            <Input
              id="staff-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="staff-phone">{t('staff.phone')}</Label>
            <Input
              id="staff-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="staff-role">{t('staff.role')}</Label>
            <Select
              id="staff-role"
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              required
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t('staff.role.' + r)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="staff-salary">{t('staff.salary')} (PKR)</Label>
            <Input
              id="staff-salary"
              type="number"
              min={0}
              step={1}
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              placeholder="0"
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="staff-status">{t('staff.status')}</Label>
          <Select
            id="staff-status"
            value={active ? 'active' : 'inactive'}
            onChange={(e) => setActive(e.target.value === 'active')}
          >
            <option value="active">{t('staff.active')}</option>
            <option value="inactive">{t('staff.inactive')}</option>
          </Select>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
