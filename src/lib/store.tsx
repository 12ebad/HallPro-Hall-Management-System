'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { RealtimePostgresChangesPayload, SupabaseClient } from '@supabase/supabase-js'
import {
  demoData,
  fetchAllData,
  mapBooking,
  mapCustomer,
  mapHall,
  mapPayment,
  mapPricingRule,
  mapProfile,
  upsertById,
  type HallProData,
  type Row,
} from './data'
import type { AppSettings, Booking, Customer, Hall, Payment, PricingRule, UserRole } from './types'
import { uid } from './utils'

export type { HallProData } from './data'

interface StoreValue extends HallProData {
  ready: boolean
  userId: string | null
  role: UserRole
  isDemo: boolean
  addHall: (data: Omit<Hall, 'id'>) => Promise<Hall>
  updateHall: (id: string, data: Partial<Hall>) => Promise<void>
  deleteHall: (id: string) => Promise<void>
  addCustomer: (data: Omit<Customer, 'id' | 'created_at'>) => Promise<Customer>
  updateCustomer: (id: string, data: Partial<Customer>) => Promise<void>
  deleteCustomer: (id: string) => Promise<void>
  addBooking: (data: Omit<Booking, 'id' | 'created_at'>) => Promise<Booking>
  updateBooking: (id: string, data: Partial<Booking>) => Promise<void>
  deleteBooking: (id: string) => Promise<void>
  addPayment: (data: Omit<Payment, 'id'>) => Promise<Payment>
  deletePayment: (id: string) => Promise<void>
  addPricingRule: (data: Omit<PricingRule, 'id'>) => Promise<PricingRule>
  updatePricingRule: (id: string, data: Partial<PricingRule>) => Promise<void>
  deletePricingRule: (id: string) => Promise<void>
  updateSettings: (data: Partial<AppSettings>) => Promise<void>
  resetSampleData: () => Promise<void>
}

const StoreContext = createContext<StoreValue | null>(null)
const DEMO_KEY = 'hallpro_demo_v1'

function normalizeDemoBookings(
  bookings: (Booking & { customer_id?: string })[],
  customers: Customer[]
): Booking[] {
  return bookings.map((legacyBooking) => {
    const linked = legacyBooking.customer_id
      ? customers.find((c) => c.id === legacyBooking.customer_id)
      : undefined
    const { customer_id: _legacyCustomerId, ...booking } = legacyBooking
    void _legacyCustomerId
    return {
      ...booking,
      customer_name: legacyBooking.customer_name || linked?.full_name || 'Customer',
      customer_phone: legacyBooking.customer_phone || linked?.phone || '',
    }
  })
}

function PayloadId(payload: RealtimePostgresChangesPayload<Row>): string | null {
  const source = payload.eventType === 'DELETE' ? payload.old : payload.new
  const id = (source as Row)?.id
  return typeof id === 'string' ? id : null
}

export function HallDataProvider({
  children,
  initialData,
  userId,
  role,
}: {
  children: React.ReactNode
  initialData?: HallProData
  userId: string | null
  role?: UserRole
}) {
  const isDemo = userId === null
  const currentRole: UserRole = isDemo ? 'admin' : (role ?? 'staff')
  const [data, setData] = useState<HallProData>(() => initialData ?? demoData())
  const [hydrated, setHydrated] = useState(false)
  const clientRef = useRef<SupabaseClient | null>(null)

  // Supabase is imported lazily so demo mode never loads the library.
  const getClient = useCallback(async (): Promise<SupabaseClient> => {
    if (clientRef.current) return clientRef.current
    const { createClient } = await import('./supabase/client')
    clientRef.current = createClient()
    return clientRef.current
  }, [])

  // Demo mode: load any previously saved local data.
  useEffect(() => {
    if (!isDemo) {
      setHydrated(true)
      return
    }
    try {
      const raw = localStorage.getItem(DEMO_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<HallProData>
        setData((prev) => {
          const customers = parsed.customers ?? prev.customers
          return {
            halls: parsed.halls ?? prev.halls,
            customers,
            bookings: parsed.bookings
              ? normalizeDemoBookings(
                  parsed.bookings as (Booking & { customer_id?: string })[],
                  customers
                )
              : prev.bookings,
            payments: parsed.payments ?? prev.payments,
            pricing_rules: parsed.pricing_rules ?? prev.pricing_rules,
            settings: parsed.settings ?? prev.settings,
          }
        })
      }
    } catch {
      // ignore corrupted local data
    }
    setHydrated(true)
  }, [isDemo])

  // Demo mode: persist local changes.
  useEffect(() => {
    if (!isDemo || !hydrated) return
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(data))
    } catch {
      // ignore quota errors
    }
  }, [isDemo, hydrated, data])

  // Realtime sync only when authenticated.
  useEffect(() => {
    if (!userId) return

    let cancelled = false
    let cleanup: (() => void) | undefined

    const onHall = (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') {
        const id = PayloadId(payload)
        setData((p) => ({ ...p, halls: p.halls.filter((h) => h.id !== id) }))
        return
      }
      const hall = mapHall(payload.new as Row)
      setData((p) => ({ ...p, halls: upsertById(p.halls, hall) }))
    }

    const onCustomer = (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') {
        const id = PayloadId(payload)
        setData((p) => ({ ...p, customers: p.customers.filter((c) => c.id !== id) }))
        return
      }
      const customer = mapCustomer(payload.new as Row)
      setData((p) => ({ ...p, customers: upsertById(p.customers, customer) }))
    }

    const onBooking = (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') {
        const id = PayloadId(payload)
        setData((p) => ({ ...p, bookings: p.bookings.filter((b) => b.id !== id) }))
        return
      }
      const booking = mapBooking(payload.new as Row)
      setData((p) => ({ ...p, bookings: upsertById(p.bookings, booking) }))
    }

    const onPayment = (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') {
        const id = PayloadId(payload)
        setData((p) => ({ ...p, payments: p.payments.filter((pay) => pay.id !== id) }))
        return
      }
      const payment = mapPayment(payload.new as Row)
      setData((p) => ({ ...p, payments: upsertById(p.payments, payment) }))
    }

    const onPricingRule = (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') {
        const id = PayloadId(payload)
        setData((p) => ({ ...p, pricing_rules: p.pricing_rules.filter((r) => r.id !== id) }))
        return
      }
      const rule = mapPricingRule(payload.new as Row)
      setData((p) => ({ ...p, pricing_rules: upsertById(p.pricing_rules, rule) }))
    }

    const onProfile = (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') return
      const row = payload.new as Row
      // Admins can see all team profiles; only apply changes to the signed-in user's own row.
      if (row.id !== userId) return
      setData((p) => ({ ...p, settings: mapProfile(row) }))
    }

    void (async () => {
      try {
        const supabase = await getClient()
        if (cancelled) return
        const channel = supabase
          .channel(`hallpro:${userId}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'halls' }, onHall)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'customers' }, onCustomer)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, onBooking)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, onPayment)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'pricing_rules' }, onPricingRule)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, onProfile)
          .subscribe()
        cleanup = () => {
          void supabase.removeChannel(channel)
        }
      } catch (err) {
        console.error('[realtime] subscription failed:', err)
      }
    })()

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [userId, getClient])

  const value = useMemo<StoreValue>(() => {
    return {
      ...data,
      ready: true,
      userId,
      role: currentRole,
      isDemo,
      addHall: async (d) => {
        if (!userId) {
          const hall: Hall = { ...d, id: uid('hall') }
          setData((p) => ({ ...p, halls: [...p.halls, hall] }))
          return hall
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('halls').insert(d).select().single()
        if (error) throw error
        const hall = mapHall(row as Row)
        setData((p) => ({ ...p, halls: upsertById(p.halls, hall) }))
        return hall
      },
      updateHall: async (id, d) => {
        if (!userId) {
          setData((p) => ({ ...p, halls: p.halls.map((h) => (h.id === id ? { ...h, ...d } : h)) }))
          return
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('halls').update(d).eq('id', id).select().single()
        if (error) throw error
        const hall = mapHall(row as Row)
        setData((p) => ({ ...p, halls: upsertById(p.halls, hall) }))
      },
      deleteHall: async (id) => {
        if (userId) {
          const sb = await getClient()
          const { error } = await sb.from('halls').delete().eq('id', id)
          if (error) throw error
        }
        setData((p) => {
          const removedBookings = new Set(p.bookings.filter((b) => b.hall_id === id).map((b) => b.id))
          return {
            ...p,
            halls: p.halls.filter((h) => h.id !== id),
            bookings: p.bookings.filter((b) => b.hall_id !== id),
            payments: p.payments.filter((pay) => !removedBookings.has(pay.booking_id)),
            pricing_rules: p.pricing_rules.filter((r) => r.hall_id !== id),
          }
        })
      },
      addCustomer: async (d) => {
        if (!userId) {
          const customer: Customer = { ...d, id: uid('cust'), created_at: new Date().toISOString() }
          setData((p) => ({ ...p, customers: [...p.customers, customer] }))
          return customer
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('customers').insert(d).select().single()
        if (error) throw error
        const customer = mapCustomer(row as Row)
        setData((p) => ({ ...p, customers: upsertById(p.customers, customer) }))
        return customer
      },
      updateCustomer: async (id, d) => {
        if (!userId) {
          setData((p) => ({
            ...p,
            customers: p.customers.map((c) => (c.id === id ? { ...c, ...d } : c)),
          }))
          return
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('customers').update(d).eq('id', id).select().single()
        if (error) throw error
        const customer = mapCustomer(row as Row)
        setData((p) => ({ ...p, customers: upsertById(p.customers, customer) }))
      },
      deleteCustomer: async (id) => {
        if (userId) {
          const sb = await getClient()
          const { error } = await sb.from('customers').delete().eq('id', id)
          if (error) throw error
        }
        setData((p) => ({
          ...p,
          customers: p.customers.filter((c) => c.id !== id),
        }))
      },
      addBooking: async (d) => {
        if (!userId) {
          const booking: Booking = { ...d, id: uid('bk'), created_at: new Date().toISOString() }
          setData((p) => ({ ...p, bookings: [...p.bookings, booking] }))
          return booking
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('bookings').insert(d).select().single()
        if (error) throw error
        const booking = mapBooking(row as Row)
        setData((p) => ({ ...p, bookings: upsertById(p.bookings, booking) }))
        return booking
      },
      updateBooking: async (id, d) => {
        if (!userId) {
          setData((p) => ({
            ...p,
            bookings: p.bookings.map((b) => (b.id === id ? { ...b, ...d } : b)),
          }))
          return
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('bookings').update(d).eq('id', id).select().single()
        if (error) throw error
        const booking = mapBooking(row as Row)
        setData((p) => ({ ...p, bookings: upsertById(p.bookings, booking) }))
      },
      deleteBooking: async (id) => {
        if (userId) {
          const sb = await getClient()
          const { error } = await sb.from('bookings').delete().eq('id', id)
          if (error) throw error
        }
        setData((p) => ({
          ...p,
          bookings: p.bookings.filter((b) => b.id !== id),
          payments: p.payments.filter((pay) => pay.booking_id !== id),
        }))
      },
      addPayment: async (d) => {
        if (!userId) {
          const payment: Payment = { ...d, id: uid('pay') }
          setData((p) => ({ ...p, payments: [...p.payments, payment] }))
          return payment
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('payments').insert(d).select().single()
        if (error) throw error
        const payment = mapPayment(row as Row)
        setData((p) => ({ ...p, payments: upsertById(p.payments, payment) }))
        return payment
      },
      deletePayment: async (id) => {
        if (userId) {
          const sb = await getClient()
          const { error } = await sb.from('payments').delete().eq('id', id)
          if (error) throw error
        }
        setData((p) => ({ ...p, payments: p.payments.filter((pay) => pay.id !== id) }))
      },
      addPricingRule: async (d) => {
        if (!userId) {
          const rule: PricingRule = { ...d, id: uid('rule') }
          setData((p) => ({ ...p, pricing_rules: [...p.pricing_rules, rule] }))
          return rule
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('pricing_rules').insert(d).select().single()
        if (error) throw error
        const rule = mapPricingRule(row as Row)
        setData((p) => ({ ...p, pricing_rules: upsertById(p.pricing_rules, rule) }))
        return rule
      },
      updatePricingRule: async (id, d) => {
        if (!userId) {
          setData((p) => ({
            ...p,
            pricing_rules: p.pricing_rules.map((r) => (r.id === id ? { ...r, ...d } : r)),
          }))
          return
        }
        const sb = await getClient()
        const { data: row, error } = await sb.from('pricing_rules').update(d).eq('id', id).select().single()
        if (error) throw error
        const rule = mapPricingRule(row as Row)
        setData((p) => ({ ...p, pricing_rules: upsertById(p.pricing_rules, rule) }))
      },
      deletePricingRule: async (id) => {
        if (userId) {
          const sb = await getClient()
          const { error } = await sb.from('pricing_rules').delete().eq('id', id)
          if (error) throw error
        }
        setData((p) => ({ ...p, pricing_rules: p.pricing_rules.filter((r) => r.id !== id) }))
      },
      updateSettings: async (d) => {
        if (!userId) {
          setData((p) => ({ ...p, settings: { ...p.settings, ...d } }))
          return
        }
        const sb = await getClient()
        const { data: row, error } = await sb
          .from('profiles')
          .upsert({ id: userId, ...d })
          .select()
          .single()
        if (error) throw error
        setData((p) => ({ ...p, settings: mapProfile(row as Row) }))
      },
      resetSampleData: async () => {
        if (!userId) {
          setData(demoData())
          return
        }
        const sb = await getClient()
        const { error } = await sb.rpc('reset_demo_data')
        if (error) throw error
        const fresh = await fetchAllData(sb, userId)
        setData(fresh)
      },
    }
  }, [data, userId, getClient, isDemo, currentRole])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useHallData() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useHallData must be used within HallDataProvider')
  return ctx
}
