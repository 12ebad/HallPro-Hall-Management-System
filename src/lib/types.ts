export type BookingStatus = 'Confirmed' | 'Pending' | 'Cancelled' | 'Completed' | 'Booked'

export type EventType =
  | 'Walima'
  | 'Baraat'
  | 'Mehndi'
  | 'Birthday'
  | 'Other'
  | 'Wedding'
  | 'Engagement'
  | 'Meeting'
  | 'Conference'
  | 'Reception'

export type PaymentMethod = 'Cash' | 'Bank' | 'Card' | 'Other'

export type UserRole = 'admin' | 'manager' | 'staff'

export interface TeamUser {
  id: string
  email: string
  full_name: string
  role: UserRole
  is_active: boolean
}

export type PricingDayType = 'weekday' | 'weekend' | 'peak'

export interface PricingRule {
  id: string
  hall_id: string
  day_type: PricingDayType
  date_range_start: string | null
  date_range_end: string | null
  price: number
  is_active: boolean
}

export interface Hall {
  id: string
  name: string
  capacity: number
  location: string
  price_per_day: number
  description: string | null
  is_active: boolean
}

export interface Customer {
  id: string
  full_name: string
  phone: string | null
  email: string | null
  address: string | null
  notes: string | null
  created_at: string
}

export interface Booking {
  id: string
  hall_id: string
  customer_name: string
  customer_phone: string
  event_type: EventType
  event_date: string // YYYY-MM-DD
  start_time: string // HH:mm
  end_time: string // HH:mm
  status: BookingStatus
  total_amount: number
  advance_amount: number
  notes: string | null
  created_at: string
}

export interface Payment {
  id: string
  booking_id: string
  amount: number
  payment_date: string // YYYY-MM-DD
  method: PaymentMethod
  notes: string | null
}

export interface AppSettings {
  business_name: string
  contact_number: string
  address: string
  currency: string
}

export interface BookingWithRelations extends Booking {
  hall?: Hall | null
  paid?: number
  balance?: number
}

export type StaffRole = 'Waiter' | 'Cook' | 'Cleaner' | 'Guard' | 'Manager'

export interface StaffMember {
  id: string
  name: string
  phone: string
  role: StaffRole
  monthly_salary: number
  is_active: boolean
  created_at: string
}

export const EVENT_TYPES: EventType[] = ['Walima', 'Baraat', 'Mehndi', 'Birthday', 'Other']

export const LEGACY_EVENT_TYPES: EventType[] = [
  'Wedding',
  'Engagement',
  'Meeting',
  'Conference',
  'Reception',
]

export const BOOKING_STATUSES: BookingStatus[] = ['Confirmed', 'Pending', 'Cancelled', 'Completed']

export const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'Bank', 'Card', 'Other']

export const STAFF_ROLES: StaffRole[] = ['Waiter', 'Cook', 'Cleaner', 'Guard', 'Manager']
