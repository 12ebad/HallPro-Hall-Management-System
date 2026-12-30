import type { SupabaseClient } from '@supabase/supabase-js'
import type { Expense, ExpenseCategory, ExpensePaymentMethod } from './expenses'
import { EXPENSE_CATEGORIES, EXPENSE_PAYMENT_METHODS } from './expenses'
import type {
  AppSettings,
  Booking,
  Customer,
  Hall,
  Payment,
  PricingRule,
  StaffMember,
  StaffRole,
} from './types'
import { STAFF_ROLES } from './types'

export type Row = Record<string, unknown>

export interface HallProData {
  halls: Hall[]
  customers: Customer[]
  bookings: Booking[]
  payments: Payment[]
  pricing_rules: PricingRule[]
  expenses: Expense[]
  staff: StaffMember[]
  settings: AppSettings
}

export interface HallProBootstrap extends HallProData {
  profileRole?: unknown
}

export const DEFAULT_SETTINGS: AppSettings = {
  business_name: 'Galaxy Wedding Halls',
  contact_number: '',
  address: '',
  currency: 'PKR',
}

export function emptyData(): HallProData {
  return {
    halls: [],
    customers: [],
    bookings: [],
    payments: [],
    pricing_rules: [],
    expenses: [],
    staff: [],
    settings: { ...DEFAULT_SETTINGS },
  }
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function optionalStr(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function num(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function hhmm(value: unknown): string {
  return typeof value === 'string' ? value.slice(0, 5) : '00:00'
}

export function mapHall(r: Row): Hall {
  return {
    id: str(r.id),
    name: str(r.name),
    capacity: num(r.capacity),
    location: str(r.location),
    price_per_day: num(r.price_per_day),
    description: optionalStr(r.description),
    is_active: r.is_active !== false,
  }
}

export function mapCustomer(r: Row): Customer {
  return {
    id: str(r.id),
    full_name: str(r.full_name),
    phone: optionalStr(r.phone),
    email: optionalStr(r.email),
    address: optionalStr(r.address),
    notes: optionalStr(r.notes),
    created_at: str(r.created_at),
  }
}

export function mapBooking(r: Row): Booking {
  return {
    id: str(r.id),
    hall_id: str(r.hall_id),
    customer_name: str(r.customer_name),
    customer_phone: str(r.customer_phone),
    event_type: (str(r.event_type) || 'Other') as Booking['event_type'],
    event_date: str(r.event_date),
    start_time: hhmm(r.start_time),
    end_time: hhmm(r.end_time),
    status: (str(r.status) || 'Pending') as Booking['status'],
    total_amount: num(r.total_amount),
    advance_amount: num(r.advance_amount),
    notes: optionalStr(r.notes),
    created_at: str(r.created_at),
  }
}

export function mapPayment(r: Row): Payment {
  return {
    id: str(r.id),
    booking_id: str(r.booking_id),
    amount: num(r.amount),
    payment_date: str(r.payment_date),
    method: (str(r.method) || 'Cash') as Payment['method'],
    notes: optionalStr(r.notes),
  }
}

export function mapPricingRule(r: Row): PricingRule {
  return {
    id: str(r.id),
    hall_id: str(r.hall_id),
    day_type: r.day_type as PricingRule['day_type'],
    date_range_start: optionalStr(r.date_range_start),
    date_range_end: optionalStr(r.date_range_end),
    price: num(r.price),
    is_active: r.is_active !== false,
  }
}

export function mapExpense(r: Row): Expense {
  const category = str(r.category)
  const method = str(r.payment_method)
  return {
    id: str(r.id),
    title: str(r.title),
    category: (EXPENSE_CATEGORIES as string[]).includes(category)
      ? (category as ExpenseCategory)
      : 'Other',
    amount: num(r.amount),
    date: str(r.date),
    paymentMethod: (EXPENSE_PAYMENT_METHODS as string[]).includes(method)
      ? (method as ExpensePaymentMethod)
      : 'Cash',
    notes: optionalStr(r.notes) ?? undefined,
  }
}

export function mapStaffMember(r: Row): StaffMember {
  const role = str(r.role)
  return {
    id: str(r.id),
    name: str(r.name),
    phone: str(r.phone),
    role: (STAFF_ROLES as string[]).includes(role) ? (role as StaffRole) : 'Waiter',
    monthly_salary: num(r.monthly_salary),
    is_active: r.is_active !== false,
    created_at: str(r.created_at),
  }
}

export function mapProfile(r: Row): AppSettings {
  return {
    business_name: str(r.business_name) || DEFAULT_SETTINGS.business_name,
    contact_number: str(r.contact_number),
    address: str(r.address),
    currency: str(r.currency) || DEFAULT_SETTINGS.currency,
  }
}

export function upsertById<T extends { id: string }>(list: T[], row: T): T[] {
  return list.some((r) => r.id === row.id) ? list.map((r) => (r.id === row.id ? row : r)) : [...list, row]
}

export async function fetchCustomers(supabase: SupabaseClient): Promise<Customer[]> {
  const { data, error } = await supabase
    .from('customers')
    .select('id, full_name, phone, email, address, notes, created_at')
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map((r) => mapCustomer(r as Row))
}

export async function fetchAllData(supabase: SupabaseClient, userId: string): Promise<HallProBootstrap> {
  const [halls, customers, bookings, payments, pricingRules, expenses, staff, profile] = await Promise.all([
    supabase
      .from('halls')
      .select('id, name, capacity, location, price_per_day, description, is_active')
      .order('created_at', { ascending: true }),
    supabase
      .from('customers')
      .select('id, full_name, phone, email, address, notes, created_at')
      .order('created_at', { ascending: true }),
    supabase
      .from('bookings')
      .select(
        'id, hall_id, customer_name, customer_phone, event_type, event_date, start_time, end_time, status, total_amount, advance_amount, notes, created_at',
      )
      .order('created_at', { ascending: true }),
    supabase
      .from('payments')
      .select('id, booking_id, amount, payment_date, method, notes')
      .order('payment_date', { ascending: true }),
    supabase
      .from('pricing_rules')
      .select('id, hall_id, day_type, date_range_start, date_range_end, price, is_active')
      .order('created_at', { ascending: true }),
    supabase
      .from('expenses')
      .select('id, title, category, amount, date, payment_method, notes')
      .order('date', { ascending: false }),
    supabase
      .from('staff')
      .select('id, name, phone, role, monthly_salary, is_active, created_at')
      .order('created_at', { ascending: true }),
    supabase
      .from('profiles')
      .select('id, business_name, contact_number, address, currency, role')
      .eq('id', userId)
      .maybeSingle(),
  ])

  const profileRow = profile.data as (Row & { role?: unknown }) | null
  return {
    halls: (halls.data ?? []).map((r) => mapHall(r as Row)),
    customers: (customers.data ?? []).map((r) => mapCustomer(r as Row)),
    bookings: (bookings.data ?? []).map((r) => mapBooking(r as Row)),
    payments: (payments.data ?? []).map((r) => mapPayment(r as Row)),
    pricing_rules: (pricingRules.data ?? []).map((r) => mapPricingRule(r as Row)),
    expenses: (expenses.data ?? []).map((r) => mapExpense(r as Row)),
    staff: (staff.data ?? []).map((r) => mapStaffMember(r as Row)),
    settings: profileRow ? mapProfile(profileRow) : { ...DEFAULT_SETTINGS },
    profileRole: profileRow?.role,
  }
}
