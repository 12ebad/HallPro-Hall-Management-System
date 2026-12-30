import { formatCurrency } from './utils'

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

export function formatExpenseAmount(amount: number): string {
  return formatCurrency(amount, 'PKR')
}
