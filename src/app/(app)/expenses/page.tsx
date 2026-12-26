import { ReceiptText } from 'lucide-react'

export const metadata = { title: 'Galaxy Wedding Halls' }

export default function ExpensesPage() {
  return (
    <div className="space-y-5 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Expenses</h1>
        <p className="mt-1 text-sm text-slate-500">Track hall expenses and vendor payments.</p>
      </div>

      <div className="rounded-2xl border border-white/70 bg-white py-16 text-center shadow-card">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#6D28D9]">
          <ReceiptText size={22} />
        </span>
        <p className="text-sm font-semibold text-slate-700">No expenses recorded</p>
        <p className="mt-1 text-xs text-slate-400">
          Expense records will appear here when connected to your accounting data.
        </p>
      </div>
    </div>
  )
}
