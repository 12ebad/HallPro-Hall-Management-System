'use client'

import { useMemo, useState } from 'react'
import { Search, Users, Phone } from 'lucide-react'
import { Input } from '@/components/ui/field'
import { useHallData } from '@/lib/store'
import { useTranslationCtx } from '@/lib/i18n'
import { bookingPaidAmount, formatCurrency } from '@/lib/utils'

interface CustomerRow {
  id: string
  full_name: string
  phone: string | null
  totalBookings: number
  totalPaid: number
}

function digits(value: string | null | undefined) {
  return (value ?? '').replace(/\D/g, '')
}

export default function CustomersView() {
  const { customers, bookings, payments, settings } = useHallData()
  const { t } = useTranslationCtx()
  const [search, setSearch] = useState('')

  const rows = useMemo<CustomerRow[]>(() => {
    const result: CustomerRow[] = customers.map((c) => ({
      id: c.id,
      full_name: c.full_name,
      phone: c.phone,
      totalBookings: 0,
      totalPaid: 0,
    }))

    const byPhone = new Map<string, CustomerRow>()
    const byName = new Map<string, CustomerRow>()
    for (const row of result) {
      const p = digits(row.phone)
      if (p) byPhone.set(p, row)
      byName.set(row.full_name.trim().toLowerCase(), row)
    }

    for (const b of bookings) {
      const bPhone = digits(b.customer_phone)
      const bName = b.customer_name.trim().toLowerCase()
      let match = (bPhone ? byPhone.get(bPhone) : undefined) ?? byName.get(bName)
      if (!match) {
        match = {
          id: `booking-customer-${b.id}`,
          full_name: b.customer_name,
          phone: b.customer_phone || null,
          totalBookings: 0,
          totalPaid: 0,
        }
        result.push(match)
        if (bPhone) byPhone.set(bPhone, match)
        if (bName) byName.set(bName, match)
      }
      match.totalBookings += 1
      match.totalPaid += bookingPaidAmount(b, payments)
    }

    const q = search.trim().toLowerCase()
    const qDigits = digits(search)
    return result
      .filter((c) => {
        if (!q) return true
        const nameMatch = c.full_name.toLowerCase().includes(q)
        const phoneMatch = qDigits.length > 0 && digits(c.phone).includes(qDigits)
        return nameMatch || phoneMatch
      })
      .sort((a, b) => a.full_name.localeCompare(b.full_name))
  }, [customers, bookings, payments, search])

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('customers.title')}</h1>
          <p className="text-sm text-slate-500">
            {customers.length} {t('customers.customer')} · {t('customers.autoNote')}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('customers.searchPlaceholder')}
            className="pl-9"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        {rows.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="mx-auto mb-2 text-slate-300" size={36} />
            <p className="text-sm text-slate-400">{t('customers.noCustomers')}</p>
          </div>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-slate-500 dark:border-slate-700 dark:bg-slate-800/40">
                  <th className="px-4 py-3 font-medium">{t('customers.customer')}</th>
                  <th className="px-4 py-3 font-medium">{t('customers.phone')}</th>
                  <th className="px-4 py-3 font-medium">{t('customers.totalBookings')}</th>
                  <th className="px-4 py-3 font-medium">{t('customers.totalPaid')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-slate-50 last:border-b-0 hover:bg-slate-50/60 dark:border-slate-800 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                          {c.full_name
                            .split(' ')
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </div>
                        <div className="font-medium text-slate-800 dark:text-slate-100">{c.full_name}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <Phone size={12} className="text-slate-400" />
                        {c.phone || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">
                      {c.totalBookings}
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-600">
                      {formatCurrency(c.totalPaid, settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {rows.map((c) => (
              <div key={c.id} className="space-y-3 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                    {c.full_name
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-800 dark:text-slate-100">
                      {c.full_name}
                    </div>
                    <div className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Phone size={12} className="shrink-0 text-slate-400" />
                      {c.phone || '—'}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F8F9FC] p-3 text-xs dark:bg-slate-800/50">
                  <div>
                    <div className="text-[10px] text-slate-400">{t('customers.totalBookings')}</div>
                    <div className="mt-0.5 font-semibold text-slate-700 dark:text-slate-200">
                      {c.totalBookings}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">{t('customers.totalPaid')}</div>
                    <div className="mt-0.5 font-semibold text-emerald-600">
                      {formatCurrency(c.totalPaid, settings.currency)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>
    </div>
  )
}
