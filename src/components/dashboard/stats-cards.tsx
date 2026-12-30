'use client'

import { memo, type CSSProperties } from 'react'
import {
  AlertCircle,
  CalendarClock,
  CalendarDays,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import AnimatedNumber from './animated-number'
import { useTranslationCtx } from '@/lib/i18n'
import { cn, formatCurrency } from '@/lib/utils'

export type StatIcon = 'total' | 'today' | 'upcoming' | 'revenue' | 'pending' | 'expenses' | 'profit'

export interface StatItem {
  label: string
  value: number
  trend: number
  icon: StatIcon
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
  pending: {
    Icon: AlertCircle,
    card: 'bg-[#FFF1F2] border-[#FFE4E6]',
    iconWrap: 'bg-white text-[#E11D48]',
    label: 'text-[#9F5B69]',
    value: 'text-[#5B1624]',
    glow: 'rgba(225, 29, 72, 0.28)',
  },
  expenses: {
    Icon: ReceiptText,
    card: 'bg-[#FEF3C7] border-[#FDE68A]',
    iconWrap: 'bg-white text-[#B45309]',
    label: 'text-[#92623C]',
    value: 'text-[#4A2B0B]',
    glow: 'rgba(180, 83, 9, 0.28)',
  },
  profit: {
    Icon: TrendingUp,
    card: 'bg-[#E0F2FE] border-[#BAE6FD]',
    iconWrap: 'bg-white text-[#0369A1]',
    label: 'text-[#3F6F8F]',
    value: 'text-[#0C2F45]',
    glow: 'rgba(3, 105, 161, 0.28)',
  },
} as const

const currencyIcons: StatIcon[] = ['revenue', 'pending', 'expenses', 'profit']

function StatsCards({
  stats,
  currency,
}: {
  stats: StatItem[]
  currency: string
}) {
  const { t } = useTranslationCtx()

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((s) => {
        const tone = tones[s.icon]
        const Icon = s.icon === 'profit' && s.value < 0 ? TrendingDown : tone.Icon
        const isCurrency = currencyIcons.includes(s.icon)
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
                  {isCurrency ? (
                    <span>{formatCurrency(s.value, currency)}</span>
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
