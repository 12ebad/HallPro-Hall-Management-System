'use client'

import { useState } from 'react'
import { Save, RotateCcw, Check } from 'lucide-react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select } from '@/components/ui/field'
import { useHallData } from '@/lib/store'

const CURRENCIES = ['PKR', 'USD', 'EUR', 'GBP', 'INR', 'AED', 'SAR']

export default function SettingsView() {
  const { settings, updateSettings, resetSampleData } = useHallData()
  const [businessName, setBusinessName] = useState(settings.business_name)
  const [contact, setContact] = useState(settings.contact_number)
  const [address, setAddress] = useState(settings.address)
  const [currency, setCurrency] = useState(settings.currency)
  const [saved, setSaved] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState('')

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await updateSettings({
        business_name: businessName.trim() || 'HallPro',
        contact_number: contact.trim(),
        address: address.trim(),
        currency,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.')
    } finally {
      setSaving(false)
    }
  }

  async function reset() {
    setError('')
    setResetting(true)
    try {
      await resetSampleData()
      setResetOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset data.')
      setResetOpen(false)
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500">Manage your business profile and preferences</p>
      </div>

      <form onSubmit={save} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Business Profile</h2>
        <div>
          <Label>Business name</Label>
          <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="HallPro" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Contact number</Label>
            <Input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="+92 3xx xxxxxxx" />
          </div>
          <div>
            <Label>Currency</Label>
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <Label>Address</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Venue address" />
        </div>
        <div className="flex items-center gap-3 pt-1">
          <Button type="submit" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving…' : 'Save Settings'}
          </Button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-sm text-emerald-600">
              <Check size={15} /> Saved
            </span>
          )}
        </div>
        {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Sample Data</h2>
        <p className="text-sm text-slate-500">
          Reset all data back to the demo sample (halls, customers, bookings and payments). Any changes you made will be
          lost.
        </p>
        <Button variant="secondary" onClick={() => setResetOpen(true)}>
          <RotateCcw size={15} /> Load Sample Data
        </Button>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset to sample data?"
        maxWidth="max-w-sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={resetting}
              onClick={reset}
            >
              {resetting ? 'Resetting…' : 'Reset Data'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This will replace all current data with the demo sample data. This action cannot be undone.
        </p>
      </Modal>
    </div>
  )
}
