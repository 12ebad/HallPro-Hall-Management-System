'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Trash2, Pencil, Wallet, CalendarDays, Hash } from 'lucide-react'
import Modal from '@/components/ui/modal'
import { Button, Input, Select } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { canManageExpenses } from '@/lib/permissions'
import { useToast } from '@/components/ui/toast'
import {
  loadExpenses,
  saveExpenses,
  formatExpenseAmount,
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
} from '@/lib/expenses'
import { todayISO, formatDate, uid } from '@/lib/utils'
import ExpenseForm from './expense-form'

const ALL_CATEGORIES: Array<'All' | ExpenseCategory> = ['All', ...EXPENSE_CATEGORIES]

export default function ExpensesView() {
  const { role } = useHallData()
  const toast = useToast()
  const canManage = canManageExpenses(role)

  const [expenses, setExpenses] = useState<Expense[]>([])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>('All')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null)

  useEffect(() => {
    setExpenses(loadExpenses())
  }, [])

  useEffect(() => {
    saveExpenses(expenses)
  }, [expenses])

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(expense: Expense) {
    setEditing(expense)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(null)
  }

  function handleSave(data: Omit<Expense, 'id'>) {
    if (editing) {
      setExpenses((prev) => prev.map((e) => (e.id === editing.id ? { ...data, id: editing.id } : e)))
      toast.success('Expense updated')
    } else {
      setExpenses((prev) => [...prev, { ...data, id: uid('exp') }])
      toast.success('Expense added')
    }
    closeForm()
  }

  function confirmDelete() {
    if (!deleteTarget) return
    setExpenses((prev) => prev.filter((e) => e.id !== deleteTarget.id))
    setDeleteTarget(null)
    toast.success('Expense deleted')
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return expenses
      .filter((e) => (categoryFilter === 'All' ? true : e.category === categoryFilter))
      .filter((e) => {
        if (!q) return true
        return [e.title, e.category, e.paymentMethod, e.notes ?? '']
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [expenses, search, categoryFilter])

  const currentMonth = todayISO().slice(0, 7)
  const totalThisMonth = expenses
    .filter((e) => e.date.startsWith(currentMonth))
    .reduce((sum, e) => sum + e.amount, 0)
  const totalToday = expenses
    .filter((e) => e.date === todayISO())
    .reduce((sum, e) => sum + e.amount, 0)

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Expenses</h1>
          <p className="text-sm text-slate-500">Track hall expenses and vendor payments.</p>
        </div>
        {canManage && (
          <Button className="sm:ml-auto" onClick={openAdd}>
            <Plus size={16} /> Add Expense
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-amber-700 text-xs font-medium">
            <CalendarDays size={14} /> Total Expenses This Month
          </div>
          <div className="text-2xl font-bold text-amber-900 mt-2">
            {formatExpenseAmount(totalThisMonth)}
          </div>
        </div>
        <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
          <div className="flex items-center gap-2 text-rose-700 text-xs font-medium">
            <Wallet size={14} /> Total Expenses Today
          </div>
          <div className="text-2xl font-bold text-rose-900 mt-2">
            {formatExpenseAmount(totalToday)}
          </div>
        </div>
        <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
          <div className="flex items-center gap-2 text-brand-700 text-xs font-medium">
            <Hash size={14} /> Total Number of Expenses
          </div>
          <div className="text-2xl font-bold text-brand-900 mt-2">{expenses.length}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expenses..."
              className="pl-9"
            />
          </div>
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'All' | ExpenseCategory)}>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Wallet className="mx-auto text-slate-300 mb-2" size={36} />
            <p className="text-sm text-slate-400">No expenses added yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Payment Method</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  {canManage && <th className="px-4 py-3 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.id} className="border-b border-slate-50 hover:bg-slate-50/60">
                    <td className="px-4 py-3 text-slate-700">{e.title}</td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{e.category}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">{formatDate(e.date)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">{e.paymentMethod}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">{formatExpenseAmount(e.amount)}</td>
                    {canManage && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="secondary"
                          className="mr-2 px-2.5 py-1.5 text-xs"
                          onClick={() => openEdit(e)}
                        >
                          <Pencil size={14} /> Edit
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          className="px-2.5 py-1.5 text-xs"
                          onClick={() => setDeleteTarget(e)}
                        >
                          <Trash2 size={14} /> Delete
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formOpen && (
        <ExpenseForm open={formOpen} initial={editing} onClose={closeForm} onSave={handleSave} />
      )}

      {deleteTarget && (
        <Modal
          open={deleteTarget !== null}
          onClose={() => setDeleteTarget(null)}
          title="Delete Expense"
          subtitle="This action cannot be undone"
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button type="button" variant="danger" onClick={confirmDelete}>
                Delete
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-700">
            Are you sure you want to delete &quot;{deleteTarget.title}&quot;?
          </p>
        </Modal>
      )}
    </div>
  )
}
