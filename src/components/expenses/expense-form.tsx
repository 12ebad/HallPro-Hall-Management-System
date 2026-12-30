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
  onSave: (data: Omit<Expense, 'id'>) => void
}

export default function ExpenseForm({ open, initial, onClose, onSave }: ExpenseFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [category, setCategory] = useState<ExpenseCategory>(initial?.category ?? 'Other')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [date, setDate] = useState(initial?.date ?? todayISO())
  const [paymentMethod, setPaymentMethod] = useState<ExpensePaymentMethod>(initial?.paymentMethod ?? 'Cash')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setTitle(initial?.title ?? '')
      setCategory(initial?.category ?? 'Other')
      setAmount(initial ? String(initial.amount) : '')
      setDate(initial?.date ?? todayISO())
      setPaymentMethod(initial?.paymentMethod ?? 'Cash')
      setNotes(initial?.notes ?? '')
      setError('')
    }
  }, [open, initial])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setError('Title is required')
    const amountValue = Number(amount)
    if (!Number.isFinite(amountValue) || amountValue <= 0)
      return setError('Amount must be a number greater than 0')
    if (!date) return setError('Date is required')
    onSave({
      title: title.trim(),
      category,
      amount: Math.round(amountValue),
      date,
      paymentMethod,
      notes: notes.trim() || undefined,
    })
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
          <Button type="submit" form="expense-form">
            {initial ? 'Save Changes' : 'Add Expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="expense-title">Title</Label>
          <Input
            id="expense-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Generator Diesel"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="expense-category">Category</Label>
            <Select id="expense-category" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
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
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label htmlFor="expense-date">Date</Label>
            <Input id="expense-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="expense-payment">Payment Method</Label>
            <Select
              id="expense-payment"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as ExpensePaymentMethod)}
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

        {error && <p className="text-sm text-rose-600">{error}</p>}
      </form>
    </Modal>
  )
}
