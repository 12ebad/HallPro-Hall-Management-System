'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Trash2, Pencil, Wallet, CalendarDays, Hash } from 'lucide-react'
import Modal from '@/components/ui/modal'
import { Button, Input, Select } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { canManageExpenses } from '@/lib/permissions'
import { useToast } from '@/components/ui/toast'
import {
  formatExpenseAmount,
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
} from '@/lib/expenses'
import { todayISO, formatDate } from '@/lib/utils'
import ExpenseForm from './expense-form'

const ALL_CATEGORIES: Array<'All' | ExpenseCategory> = ['All', ...EXPENSE_CATEGORIES]

export default function ExpensesView() {
  const {
    expenses,
    role,
    addExpense,
    updateExpense,
    deleteExpense,
  } = useHallData()
  const toast = useToast()
  const canManage = canManageExpenses(role)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>('All')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!canManage) return
    if (new URLSearchParams(window.location.search).get('new') === '1') {
      setEditing(null)
      setFormOpen(true)
    }
  }, [canManage])

  function openAdd() {
    if (!canManage) return
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(expense: Expense) {
    if (!canManage) return
    setEditing(expense)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(null)
  }

  async function handleSave(data: Omit<Expense, 'id'>) {
    if (editing) {
      await updateExpense(editing.id, data)
      toast.success('Expense updated')
    } else {
      await addExpense(data)
      toast.success('Expense added')
    }
    closeForm()
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteExpense(deleteTarget.id)
      toast.success('Expense deleted')
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the expense.')
    } finally {
      setDeleting(false)
    }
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
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Expenses</h1>
          <p className="text-sm text-slate-500">Track hall expenses and vendor payments.</p>
        </div>
        {canManage && (
          <Button className="sm:ml-auto" onClick={openAdd}>
            <Plus size={16} /> Add Expense
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-100 bg-amber-50 p-3.5 sm:block sm:p-4">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-amber-700 sm:text-xs">
            <CalendarDays size={14} className="shrink-0" /> Total Expenses This Month
          </div>
          <div className="whitespace-nowrap text-base font-bold text-amber-900 sm:mt-2 sm:text-2xl">
            {formatExpenseAmount(totalThisMonth)}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-3.5 sm:block sm:p-4">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-rose-700 sm:text-xs">
            <Wallet size={14} className="shrink-0" /> Total Expenses Today
          </div>
          <div className="whitespace-nowrap text-base font-bold text-rose-900 sm:mt-2 sm:text-2xl">
            {formatExpenseAmount(totalToday)}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-3.5 sm:block sm:p-4">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-brand-700 sm:text-xs">
            <Hash size={14} className="shrink-0" /> Total Number of Expenses
          </div>
          <div className="whitespace-nowrap text-base font-bold text-brand-900 sm:mt-2 sm:text-2xl">
            {expenses.length}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expenses..."
              className="pl-9"
            />
          </div>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | ExpenseCategory)}
          >
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Wallet className="mx-auto mb-2 text-slate-300" size={36} />
            <p className="text-sm text-slate-400">No expenses added yet</p>
          </div>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-slate-500 dark:border-slate-700 dark:bg-slate-800/40">
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Payment Method</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  {canManage && <th className="px-4 py-3 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr
                    key={e.id}
                    className="border-b border-slate-50 last:border-b-0 hover:bg-slate-50/60 dark:border-slate-800 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{e.title}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                      {e.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                      {formatDate(e.date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                      {e.paymentMethod}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                      {formatExpenseAmount(e.amount)}
                    </td>
                    {canManage && (
                      <td className="whitespace-nowrap px-4 py-3 text-right">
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

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {filtered.map((e) => (
              <div key={e.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="break-words font-semibold text-slate-800 dark:text-slate-100">
                      {e.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {formatDate(e.date)} · {e.paymentMethod}
                    </div>
                  </div>
                  <div className="whitespace-nowrap text-sm font-bold text-slate-800 dark:text-slate-100">
                    {formatExpenseAmount(e.amount)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {e.category}
                  </span>
                  {canManage && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        className="px-2.5 py-1.5 text-xs"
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
                    </div>
                  )}
                </div>
                {e.notes && (
                  <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                    {e.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
          </>
        )}
      </div>

      {canManage && formOpen && (
        <ExpenseForm open={formOpen} initial={editing} onClose={closeForm} onSave={handleSave} />
      )}

      {canManage && deleteTarget && (
        <Modal
          open={deleteTarget !== null}
          onClose={() => setDeleteTarget(null)}
          title="Delete Expense"
          subtitle="This action cannot be undone"
          maxWidth="max-w-sm"
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button type="button" variant="danger" disabled={deleting} onClick={() => void confirmDelete()}>
                {deleting ? 'Deleting...' : 'Delete'}
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Are you sure you want to delete &quot;{deleteTarget.title}&quot;?
          </p>
        </Modal>
      )}
    </div>
  )
}
