'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { RealtimePostgresChangesPayload, SupabaseClient } from '@supabase/supabase-js'
import {
  emptyData,
  mapBooking,
  mapCustomer,
  mapExpense,
  mapHall,
  mapPayment,
  mapPricingRule,
  mapProfile,
  mapStaffMember,
  upsertById,
  type HallProData,
  type Row,
} from './data'
import type { Expense } from './expenses'
import type {
  AppSettings,
  Booking,
  Hall,
  Payment,
  PricingRule,
  StaffMember,
  UserRole,
} from './types'

export type { HallProData } from './data'

interface StoreValue extends HallProData {
  ready: boolean
  userId: string | null
  role: UserRole
  isDemo: boolean
  addHall: (data: Omit<Hall, 'id'>) => Promise<Hall>
  updateHall: (id: string, data: Partial<Hall>) => Promise<void>
  deleteHall: (id: string) => Promise<void>
  addBooking: (data: Omit<Booking, 'id' | 'created_at'>) => Promise<Booking>
  updateBooking: (id: string, data: Partial<Booking>) => Promise<void>
  deleteBooking: (id: string) => Promise<void>
  addPayment: (data: Omit<Payment, 'id'>) => Promise<Payment>
  deletePayment: (id: string) => Promise<void>
  addPricingRule: (data: Omit<PricingRule, 'id'>) => Promise<PricingRule>
  updatePricingRule: (id: string, data: Partial<PricingRule>) => Promise<void>
  deletePricingRule: (id: string) => Promise<void>
  addExpense: (data: Omit<Expense, 'id'>) => Promise<Expense>
  updateExpense: (id: string, data: Partial<Expense>) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
  addStaff: (data: Omit<StaffMember, 'id' | 'created_at'>) => Promise<StaffMember>
  updateStaff: (id: string, data: Partial<StaffMember>) => Promise<void>
  deleteStaff: (id: string) => Promise<void>
  updateSettings: (data: Partial<AppSettings>) => Promise<void>
}

const StoreContext = createContext<StoreValue | null>(null)

function payloadId(payload: RealtimePostgresChangesPayload<Row>): string | null {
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
  const currentRole: UserRole = role ?? 'admin'
  const [data, setData] = useState<HallProData>(() => initialData ?? emptyData())
  const clientRef = useRef<SupabaseClient | null>(null)

  const getClient = useCallback(async (): Promise<SupabaseClient> => {
    if (clientRef.current) return clientRef.current
    const { createClient } = await import('./supabase/client')
    clientRef.current = createClient()
    return clientRef.current
  }, [])

  const requireClient = useCallback(async (): Promise<SupabaseClient> => {
    if (!userId) throw new Error('You must be signed in to save changes.')
    return getClient()
  }, [getClient, userId])

  // Realtime sync for all workspace tables.
  useEffect(() => {
    if (!userId) return

    let cancelled = false
    let cleanup: (() => void) | undefined
    let idleId: number | undefined
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const listHandler = <T extends { id: string }>(
      key: 'halls' | 'customers' | 'bookings' | 'payments' | 'pricing_rules' | 'expenses' | 'staff',
      mapper: (row: Row) => T
    ) => (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') {
        const id = payloadId(payload)
        setData((p) => ({ ...p, [key]: (p[key] as unknown as T[]).filter((row) => row.id !== id) }))
        return
      }
      const row = mapper(payload.new as Row)
      setData((p) => ({ ...p, [key]: upsertById(p[key] as unknown as T[], row) }))
    }

    const onProfile = (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') return
      const row = payload.new as Row
      if (row.id !== userId) return
      setData((p) => ({ ...p, settings: mapProfile(row) }))
    }

    const start = () => {
      void (async () => {
        try {
          const supabase = await getClient()
          if (cancelled) return
          const channel = supabase
            .channel(`hallpro:${userId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'halls' }, listHandler('halls', mapHall))
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'customers' },
              listHandler('customers', mapCustomer)
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'bookings' },
              listHandler('bookings', mapBooking)
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'payments' },
              listHandler('payments', mapPayment)
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'pricing_rules' },
              listHandler('pricing_rules', mapPricingRule)
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'expenses' },
              listHandler('expenses', mapExpense)
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'staff' },
              listHandler('staff', mapStaffMember)
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
              onProfile
            )
            .subscribe()
          cleanup = () => {
            void supabase.removeChannel(channel)
          }
        } catch (err) {
          console.error('[realtime] subscription failed:', err)
        }
      })()
    }

    // Defer loading the Supabase client and opening the realtime websocket so
    // the first paint and hydration are not blocked by it.
    const canIdle = typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function'
    if (canIdle) {
      idleId = window.requestIdleCallback(start, { timeout: 2500 })
    } else {
      timeoutId = setTimeout(start, 1200)
    }

    return () => {
      cancelled = true
      if (idleId !== undefined && typeof window !== 'undefined' && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      }
      if (timeoutId !== undefined) clearTimeout(timeoutId)
      cleanup?.()
    }
  }, [userId, getClient])

  const value = useMemo<StoreValue>(() => {
    return {
      ...data,
      ready: true,
      userId,
      role: currentRole,
      isDemo: false,
      addHall: async (d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb.from('halls').insert(d).select().single()
        if (error) throw error
        const hall = mapHall(row as Row)
        setData((p) => ({ ...p, halls: upsertById(p.halls, hall) }))
        return hall
      },
      updateHall: async (id, d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb.from('halls').update(d).eq('id', id).select().single()
        if (error) throw error
        const hall = mapHall(row as Row)
        setData((p) => ({ ...p, halls: upsertById(p.halls, hall) }))
      },
      deleteHall: async (id) => {
        const sb = await requireClient()
        const { error } = await sb.from('halls').delete().eq('id', id)
        if (error) throw error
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
      addBooking: async (d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb.from('bookings').insert(d).select().single()
        if (error) throw error
        const booking = mapBooking(row as Row)
        setData((p) => ({ ...p, bookings: upsertById(p.bookings, booking) }))
        return booking
      },
      updateBooking: async (id, d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb.from('bookings').update(d).eq('id', id).select().single()
        if (error) throw error
        const booking = mapBooking(row as Row)
        setData((p) => ({ ...p, bookings: upsertById(p.bookings, booking) }))
      },
      deleteBooking: async (id) => {
        const sb = await requireClient()
        const { error } = await sb.from('bookings').delete().eq('id', id)
        if (error) throw error
        setData((p) => ({
          ...p,
          bookings: p.bookings.filter((b) => b.id !== id),
          payments: p.payments.filter((pay) => pay.booking_id !== id),
        }))
      },
      addPayment: async (d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb.from('payments').insert(d).select().single()
        if (error) throw error
        const payment = mapPayment(row as Row)
        setData((p) => ({ ...p, payments: upsertById(p.payments, payment) }))
        return payment
      },
      deletePayment: async (id) => {
        const sb = await requireClient()
        const { error } = await sb.from('payments').delete().eq('id', id)
        if (error) throw error
        setData((p) => ({ ...p, payments: p.payments.filter((pay) => pay.id !== id) }))
      },
      addPricingRule: async (d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb.from('pricing_rules').insert(d).select().single()
        if (error) throw error
        const rule = mapPricingRule(row as Row)
        setData((p) => ({ ...p, pricing_rules: upsertById(p.pricing_rules, rule) }))
        return rule
      },
      updatePricingRule: async (id, d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb.from('pricing_rules').update(d).eq('id', id).select().single()
        if (error) throw error
        const rule = mapPricingRule(row as Row)
        setData((p) => ({ ...p, pricing_rules: upsertById(p.pricing_rules, rule) }))
      },
      deletePricingRule: async (id) => {
        const sb = await requireClient()
        const { error } = await sb.from('pricing_rules').delete().eq('id', id)
        if (error) throw error
        setData((p) => ({ ...p, pricing_rules: p.pricing_rules.filter((r) => r.id !== id) }))
      },
      addExpense: async (d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb
          .from('expenses')
          .insert({
            title: d.title,
            category: d.category,
            amount: d.amount,
            date: d.date,
            payment_method: d.paymentMethod,
            notes: d.notes ?? null,
          })
          .select()
          .single()
        if (error) throw error
        const expense = mapExpense(row as Row)
        setData((p) => ({ ...p, expenses: upsertById(p.expenses, expense) }))
        return expense
      },
      updateExpense: async (id, d) => {
        const sb = await requireClient()
        const patch: Row = {}
        if (d.title !== undefined) patch.title = d.title
        if (d.category !== undefined) patch.category = d.category
        if (d.amount !== undefined) patch.amount = d.amount
        if (d.date !== undefined) patch.date = d.date
        if (d.paymentMethod !== undefined) patch.payment_method = d.paymentMethod
        if (d.notes !== undefined) patch.notes = d.notes ?? null
        const { data: row, error } = await sb.from('expenses').update(patch).eq('id', id).select().single()
        if (error) throw error
        const expense = mapExpense(row as Row)
        setData((p) => ({ ...p, expenses: upsertById(p.expenses, expense) }))
      },
      deleteExpense: async (id) => {
        const sb = await requireClient()
        const { error } = await sb.from('expenses').delete().eq('id', id)
        if (error) throw error
        setData((p) => ({ ...p, expenses: p.expenses.filter((e) => e.id !== id) }))
      },
      addStaff: async (d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb
          .from('staff')
          .insert({
            name: d.name,
            phone: d.phone,
            role: d.role,
            monthly_salary: d.monthly_salary,
            is_active: d.is_active,
          })
          .select()
          .single()
        if (error) throw error
        const member = mapStaffMember(row as Row)
        setData((p) => ({ ...p, staff: upsertById(p.staff, member) }))
        return member
      },
      updateStaff: async (id, d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb.from('staff').update(d).eq('id', id).select().single()
        if (error) throw error
        const member = mapStaffMember(row as Row)
        setData((p) => ({ ...p, staff: upsertById(p.staff, member) }))
      },
      deleteStaff: async (id) => {
        const sb = await requireClient()
        const { error } = await sb.from('staff').delete().eq('id', id)
        if (error) throw error
        setData((p) => ({ ...p, staff: p.staff.filter((s) => s.id !== id) }))
      },
      updateSettings: async (d) => {
        const sb = await requireClient()
        const { data: row, error } = await sb
          .from('profiles')
          .upsert({ id: userId, ...d })
          .select()
          .single()
        if (error) throw error
        setData((p) => ({ ...p, settings: mapProfile(row as Row) }))
      },
    }
  }, [data, userId, currentRole, requireClient])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useHallData() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useHallData must be used within HallDataProvider')
  return ctx
}
