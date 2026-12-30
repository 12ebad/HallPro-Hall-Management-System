'use client'

import { useEffect, useState } from 'react'
import Modal from '@/components/ui/modal'
import { Button, Input, Label, Select, Textarea } from '@/components/ui/field'
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  type Expense,
  type ExpenseCategory,
  type ExpensePaymentMethod,
} from '@/lib/expenses'
import { todayISO } from '@/lib/utils'

interface ExpenseFormProps {
  open: boolean
  initial: Expense | null
  onClose: () => void
  onSave: (data: Omit<Expense, 'id'>) => Promise<void>
}

export default function ExpenseForm({ open, initial, onClose, onSave }: ExpenseFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [category, setCategory] = useState<ExpenseCategory>(initial?.category ?? 'Other')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [date, setDate] = useState(initial?.date ?? todayISO())
  const [paymentMethod, setPaymentMethod] = useState<ExpensePaymentMethod>(initial?.paymentMethod ?? 'Cash')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setTitle(initial?.title ?? '')
      setCategory(initial?.category ?? 'Other')
      setAmount(initial ? String(initial.amount) : '')
      setDate(initial?.date ?? todayISO())
      setPaymentMethod(initial?.paymentMethod ?? 'Cash')
      setNotes(initial?.notes ?? '')
      setError('')
      setSaving(false)
    }
  }, [open, initial])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setError('')
    if (!title.trim()) return setError('Title is required')
    if (!category) return setError('Category is required')
    if (!amount.trim()) return setError('Amount is required')
    const amountValue = Number(amount)
    if (!Number.isFinite(amountValue) || amountValue <= 0)
      return setError('Amount must be a number greater than 0')
    if (!date) return setError('Date is required')
    if (!paymentMethod) return setError('Payment method is required')
    setSaving(true)
    try {
      await onSave({
        title: title.trim(),
        category,
        amount: Math.round(amountValue),
        date,
        paymentMethod,
        notes: notes.trim() || undefined,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the expense.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Expense' : 'Add Expense'}
      subtitle="Enter the expense details"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" disabled={saving}>
            {saving ? 'Saving...' : initial ? 'Save Changes' : 'Add Expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="expense-title">Title</Label>
          <Input
            id="expense-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Generator Diesel"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="expense-category">Category</Label>
            <Select
              id="expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              required
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="expense-amount">Amount (PKR)</Label>
            <Input
              id="expense-amount"
              type="number"
              min="0"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="expense-date">Date</Label>
            <Input
              id="expense-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="expense-payment">Payment Method</Label>
            <Select
              id="expense-payment"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as ExpensePaymentMethod)}
              required
            >
              {EXPENSE_PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="expense-notes">Notes (optional)</Label>
          <Textarea
            id="expense-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add any extra details"
          />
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
