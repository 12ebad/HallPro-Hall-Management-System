'use client'

import { memo, useEffect, useState, type CSSProperties } from 'react'
import {
  CalendarClock,
  CalendarDays,
  Eye,
  EyeOff,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import AnimatedNumber from './animated-number'
import { useTranslationCtx } from '@/lib/i18n'
import { cn, formatCurrency } from '@/lib/utils'

export type StatIcon = 'total' | 'today' | 'upcoming' | 'profit'

export interface StatItem {
  label: string
  value: number
  trend: number
  icon: StatIcon
}

const EARNINGS_HIDDEN_KEY = 'hallpro_earnings_hidden_v1'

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
  profit: {
    Icon: TrendingUp,
    card: 'bg-[#E0F2FE] border-[#BAE6FD]',
    iconWrap: 'bg-white text-[#0369A1]',
    label: 'text-[#3F6F8F]',
    value: 'text-[#0C2F45]',
    glow: 'rgba(3, 105, 161, 0.28)',
  },
} as const

const currencyIcons: StatIcon[] = ['profit']

function StatsCards({
  stats,
  currency,
}: {
  stats: StatItem[]
  currency: string
}) {
  const { t } = useTranslationCtx()
  // Privacy first: earnings start hidden until the user chooses to reveal them.
  const [earningsHidden, setEarningsHidden] = useState(true)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(EARNINGS_HIDDEN_KEY)
      if (saved !== null) setEarningsHidden(saved !== 'false')
    } catch {
      // Keep the default hidden state if storage is unavailable.
    }
  }, [])

  function toggleEarnings() {
    setEarningsHidden((current) => {
      const next = !current
      try {
        window.localStorage.setItem(EARNINGS_HIDDEN_KEY, String(next))
      } catch {
        // ignore quota errors
      }
      return next
    })
  }

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3">
      {stats.map((s) => {
        const tone = tones[s.icon]
        const Icon = s.icon === 'profit' && s.value < 0 ? TrendingDown : tone.Icon
        const isCurrency = currencyIcons.includes(s.icon)
        const isEarnings = s.icon === 'profit'
        return (
          <div
            key={s.label}
            style={{ '--card-glow': tone.glow } as CSSProperties}
            className={cn(
              'group relative min-w-0 overflow-hidden rounded-xl border p-2.5 shadow-card transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_20px_38px_-16px_var(--card-glow)] sm:p-3.5',
              tone.card
            )}
          >
            <div className="flex items-start justify-between gap-1.5 sm:gap-2">
              <div className="min-w-0">
                <div className={cn('truncate text-[9px] font-semibold leading-tight sm:text-[11px]', tone.label)}>
                  {t(s.label)}
                </div>
                <div
                  className={cn(
                    'mt-1.5 truncate text-[12px] font-bold leading-none tracking-tight tabular-nums sm:text-[20px]',
                    tone.value
                  )}
                >
                  {isCurrency ? (
                    <span>
                      {isEarnings && earningsHidden
                        ? `${currency || 'PKR'} ••••••`
                        : formatCurrency(s.value, currency)}
                    </span>
                  ) : (
                    <AnimatedNumber value={s.value} />
                  )}
                </div>
              </div>
              {isEarnings ? (
                <button
                  type="button"
                  onClick={toggleEarnings}
                  aria-label={earningsHidden ? t('dashboard.showEarnings') : t('dashboard.hideEarnings')}
                  aria-pressed={!earningsHidden}
                  title={earningsHidden ? t('dashboard.showEarnings') : t('dashboard.hideEarnings')}
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-sm transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]/40 sm:h-9 sm:w-9',
                    tone.iconWrap
                  )}
                >
                  {earningsHidden ? <Eye size={14} strokeWidth={2} /> : <EyeOff size={14} strokeWidth={2} />}
                </button>
              ) : (
                <div
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-sm transition-transform duration-300 ease-out group-hover:scale-110 sm:h-9 sm:w-9',
                    tone.iconWrap
                  )}
                >
                  <Icon size={14} strokeWidth={2} />
                </div>
              )}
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
