'use client'

import { memo, type CSSProperties } from 'react'
import { CalendarDays, CalendarClock, TrendingUp, TrendingDown, Wallet } from 'lucide-react'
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
    spark: '#6D28D9',
    glow: 'rgba(109, 40, 217, 0.32)',
    points: [0.28, 0.46, 0.38, 0.58, 0.5, 0.72, 0.64, 0.86],
  },
  today: {
    Icon: CalendarClock,
    card: 'bg-[#E8F8EF] border-[#D4F0E0]',
    iconWrap: 'bg-white text-[#16A34A]',
    label: 'text-[#4C8A69]',
    value: 'text-[#123D2A]',
    spark: '#16A34A',
    glow: 'rgba(22, 163, 74, 0.32)',
    points: [0.34, 0.48, 0.42, 0.56, 0.52, 0.68, 0.62, 0.8],
  },
  upcoming: {
    Icon: TrendingUp,
    card: 'bg-[#FFF2E1] border-[#FBE3C4]',
    iconWrap: 'bg-white text-[#F59E0B]',
    label: 'text-[#A9783B]',
    value: 'text-[#5A3510]',
    spark: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.34)',
    points: [0.32, 0.44, 0.4, 0.58, 0.54, 0.7, 0.66, 0.86],
  },
  revenue: {
    Icon: Wallet,
    card: 'bg-[#E8F8EF] border-[#D4F0E0]',
    iconWrap: 'bg-white text-[#0F9D6B]',
    label: 'text-[#4C8A69]',
    value: 'text-[#123D2A]',
    spark: '#0F9D6B',
    glow: 'rgba(15, 157, 107, 0.32)',
    points: [0.3, 0.46, 0.4, 0.6, 0.56, 0.74, 0.7, 0.9],
  },
} as const

type Point = { x: number; y: number }

function smoothPath(points: Point[]) {
  if (points.length === 0) return ''
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

function Sparkline({ icon, trend }: { icon: StatItem['icon']; trend: number }) {
  const tone = tones[icon]
  const width = 72
  const height = 26
  const inset = 3
  const values = trend >= 0 ? tone.points : tone.points.map((v) => 1 - v)
  const points = values.map((v, i) => ({
    x: (i / (values.length - 1)) * width,
    y: height - inset - v * (height - inset * 2),
  }))
  const line = smoothPath(points)
  const last = points[points.length - 1]

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0 origin-bottom-right transition-[filter,transform] duration-300 ease-out group-hover:scale-105 group-hover:brightness-125 group-hover:drop-shadow-[0_0_7px_var(--card-glow)]"
    >
      <path d={line} stroke={tone.spark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r="2.4" fill={tone.spark} />
    </svg>
  )
}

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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const tone = tones[s.icon]
          const Icon = tone.Icon
          const up = s.trend >= 0
          const isRevenue = s.icon === 'revenue'
          return (
            <div
              key={s.label}
              style={{ '--card-glow': tone.glow } as CSSProperties}
              className={cn(
                'group relative overflow-hidden rounded-2xl border p-4 shadow-card transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_20px_38px_-16px_var(--card-glow)] sm:p-5',
                tone.card
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className={cn('text-xs font-semibold', tone.label)}>{t(s.label)}</div>
                  <div className={cn('mt-2 whitespace-nowrap text-[22px] font-bold leading-none tracking-tight tabular-nums sm:text-[26px]', tone.value)}>
                    {isRevenue ? (
                      formatRevenue(s.value, currency)
                    ) : (
                      <AnimatedNumber value={s.value} />
                    )}
                  </div>
                </div>
                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform duration-300 ease-out group-hover:scale-110',
                    tone.iconWrap
                  )}
                >
                  <Icon size={19} strokeWidth={2} />
                </div>
              </div>

              <div className="mt-5 flex items-end justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full bg-white/75 px-2 py-1 text-[10px] font-semibold',
                    up ? 'text-emerald-600' : 'text-rose-600'
                  )}
                >
                  {up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                  {up ? '+' : ''}
                  {s.trend}%
                </span>
                <Sparkline icon={s.icon} trend={s.trend} />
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
