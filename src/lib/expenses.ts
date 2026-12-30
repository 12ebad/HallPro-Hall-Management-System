export type ExpenseCategory =
  | 'Electricity Bill'
  | 'Gas Bill'
  | 'Generator Fuel'
  | 'Decoration'
  | 'Catering'
  | 'Sound System'
  | 'Cleaning'
  | 'Maintenance/Repair'
  | 'Staff Payment'
  | 'Other'

export type ExpensePaymentMethod = 'Cash' | 'Bank Transfer' | 'JazzCash' | 'EasyPaisa'

export interface Expense {
  id: string
  title: string
  category: ExpenseCategory
  amount: number
  date: string
  paymentMethod: ExpensePaymentMethod
  notes?: string
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Electricity Bill',
  'Gas Bill',
  'Generator Fuel',
  'Decoration',
  'Catering',
  'Sound System',
  'Cleaning',
  'Maintenance/Repair',
  'Staff Payment',
  'Other',
]

export const EXPENSE_PAYMENT_METHODS: ExpensePaymentMethod[] = [
  'Cash',
  'Bank Transfer',
  'JazzCash',
  'EasyPaisa',
]

const EXPENSES_KEY = 'hallpro_expenses_v1'

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function isCategory(value: unknown): value is ExpenseCategory {
  return typeof value === 'string' && (EXPENSE_CATEGORIES as string[]).includes(value)
}

function isPaymentMethod(value: unknown): value is ExpensePaymentMethod {
  return typeof value === 'string' && (EXPENSE_PAYMENT_METHODS as string[]).includes(value)
}

export function loadExpenses(): Expense[] {
  if (!canUseStorage()) return []
  try {
    const raw = window.localStorage.getItem(EXPENSES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Partial<Expense>[]
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((e) => e && typeof e.id === 'string' && typeof e.title === 'string' && typeof e.date === 'string')
      .map((e) => ({
        id: e.id as string,
        title: e.title as string,
        category: isCategory(e.category) ? e.category : 'Other',
        amount: typeof e.amount === 'number' && Number.isFinite(e.amount) ? e.amount : 0,
        date: typeof e.date === 'string' ? e.date : '',
        paymentMethod: isPaymentMethod(e.paymentMethod) ? e.paymentMethod : 'Cash',
        notes: typeof e.notes === 'string' ? e.notes : undefined,
      }))
  } catch {
    return []
  }
}

export function saveExpenses(expenses: Expense[]) {
  if (!canUseStorage()) return
  try {
    window.localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses))
  } catch {
    // ignore quota errors
  }
}

export function formatExpenseAmount(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-PK')}`
}
