'use client'

import { memo, type CSSProperties } from 'react'
import { CalendarDays, CalendarClock, TrendingUp, Wallet } from 'lucide-react'
import AnimatedNumber from './animated-number'
import { useTranslationCtx } from '@/lib/i18n'
import { cn, formatCurrency } from '@/lib/utils'

export interface StatItem {
  label: string
  value: number
  trend: number
  icon: 'total' | 'today' | 'upcoming' | 'revenue'
}

const tones = {
  total: {
    Icon: CalendarDays,
    card: 'bg-[#F1EBFF] border-[#E4D9FF]',
    iconWrap: 'bg-white text-[#6D28D9]',
    label: 'text-[#6B5AA6]',
    value: 'text-[#2D1B5E]',
    glow: 'rgba(109, 40, 217, 0.32)',
  },
  today: {
    Icon: CalendarClock,
    card: 'bg-[#E8F8EF] border-[#D4F0E0]',
    iconWrap: 'bg-white text-[#16A34A]',
    label: 'text-[#4C8A69]',
    value: 'text-[#123D2A]',
    glow: 'rgba(22, 163, 74, 0.32)',
  },
  upcoming: {
    Icon: TrendingUp,
    card: 'bg-[#FFF2E1] border-[#FBE3C4]',
    iconWrap: 'bg-white text-[#F59E0B]',
    label: 'text-[#A9783B]',
    value: 'text-[#5A3510]',
    glow: 'rgba(245, 158, 11, 0.34)',
  },
  revenue: {
    Icon: Wallet,
    card: 'bg-[#E8F8EF] border-[#D4F0E0]',
    iconWrap: 'bg-white text-[#0F9D6B]',
    label: 'text-[#4C8A69]',
    value: 'text-[#123D2A]',
    glow: 'rgba(15, 157, 107, 0.32)',
  },
} as const

function formatRevenue(value: number, currency: string) {
  if (currency === 'PKR') return `Rs. ${Math.round(value).toLocaleString('en-PK')}`
  return formatCurrency(value, currency)
}

function StatsCards({
  stats,
  currency,
}: {
  stats: StatItem[]
  currency: string
}) {
  const { t } = useTranslationCtx()

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
      {stats.map((s) => {
        const tone = tones[s.icon]
        const Icon = tone.Icon
        const isRevenue = s.icon === 'revenue'
        return (
          <div
            key={s.label}
            style={{ '--card-glow': tone.glow } as CSSProperties}
            className={cn(
              'group relative overflow-hidden rounded-xl border p-3 shadow-card transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_20px_38px_-16px_var(--card-glow)] sm:p-3.5',
              tone.card
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className={cn('text-[10px] font-semibold leading-tight', tone.label)}>{t(s.label)}</div>
                <div className={cn('mt-1 whitespace-nowrap text-[18px] font-bold leading-none tracking-tight tabular-nums sm:text-[20px]', tone.value)}>
                  {isRevenue ? (
                    formatRevenue(s.value, currency)
                  ) : (
                    <AnimatedNumber value={s.value} />
                  )}
                </div>
              </div>
              <div
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-sm transition-transform duration-300 ease-out group-hover:scale-110',
                  tone.iconWrap
                )}
              >
                <Icon size={16} strokeWidth={2} />
              </div>
            </div>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-0 group-hover:animate-[statCardShine_0.9s_ease-out_forwards] dark:via-white/10"
            />
          </div>
        )
      })}
    </div>
  )
}

export default memo(StatsCards)
