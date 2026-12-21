'use client'

import { memo, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, CheckCircle2, Eye, EyeOff, TrendingUp, TrendingDown, Wallet, XCircle } from 'lucide-react'
import AnimatedNumber from './animated-number'
import { useTranslationCtx } from '@/lib/i18n'
import { cn, formatCurrency } from '@/lib/utils'

export type StatsPeriod = 'weekly' | 'monthly' | 'yearly'

export interface StatItem {
  label: string
  value: number
  trend: number
  icon: 'total' | 'confirmed' | 'earnings' | 'cancelled'
}

const PERIODS: StatsPeriod[] = ['weekly', 'monthly', 'yearly']

const tones = {
  total: {
    Icon: CalendarDays,
    iconWrap: 'from-blue-500 to-blue-600 shadow-blue-500/35',
    accent: 'from-blue-400 via-blue-500 to-blue-600',
    glow: 'bg-blue-400/25',
    watermark: 'text-blue-600 dark:text-blue-400',
    sparkColor: '#3b82f6',
    hoverShadow: 'hover:shadow-blue-200/70 dark:hover:shadow-blue-900/40',
    sparkPoints: [0.32, 0.48, 0.4, 0.62, 0.52, 0.74, 0.66, 0.88],
  },
  confirmed: {
    Icon: CheckCircle2,
    iconWrap: 'from-emerald-400 to-emerald-600 shadow-emerald-500/35',
    accent: 'from-emerald-400 via-emerald-500 to-emerald-600',
    glow: 'bg-emerald-400/25',
    watermark: 'text-emerald-600 dark:text-emerald-400',
    sparkColor: '#10b981',
    hoverShadow: 'hover:shadow-emerald-200/70 dark:hover:shadow-emerald-900/40',
    sparkPoints: [0.36, 0.5, 0.44, 0.58, 0.54, 0.7, 0.68, 0.84],
  },
  earnings: {
    Icon: Wallet,
    iconWrap: 'from-amber-400 to-orange-500 shadow-amber-500/35',
    accent: 'from-amber-400 via-amber-500 to-orange-500',
    glow: 'bg-amber-400/25',
    watermark: 'text-amber-600 dark:text-amber-400',
    sparkColor: '#f59e0b',
    hoverShadow: 'hover:shadow-amber-200/70 dark:hover:shadow-amber-900/40',
    sparkPoints: [0.38, 0.5, 0.46, 0.6, 0.57, 0.72, 0.78, 0.92],
  },
  cancelled: {
    Icon: XCircle,
    iconWrap: 'from-rose-400 to-rose-600 shadow-rose-500/35',
    accent: 'from-rose-400 via-rose-500 to-rose-600',
    glow: 'bg-rose-400/25',
    watermark: 'text-rose-600 dark:text-rose-400',
    sparkColor: '#f43f5e',
    hoverShadow: 'hover:shadow-rose-200/70 dark:hover:shadow-rose-900/40',
    sparkPoints: [0.34, 0.5, 0.42, 0.6, 0.52, 0.68, 0.6, 0.76],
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
  const width = 86
  const height = 30
  const inset = 4
  const values = trend >= 0 ? tone.sparkPoints : tone.sparkPoints.map((v) => 1 - v)
  const points = values.map((v, i) => ({
    x: (i / (values.length - 1)) * width,
    y: height - inset - v * (height - inset * 2),
  }))
  const line = smoothPath(points)
  const area = `${line} L ${width} ${height} L 0 ${height} Z`
  const last = points[points.length - 1]
  const gradientId = `stat-spark-${icon}`

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tone.sparkColor} stopOpacity="0.24" />
          <stop offset="100%" stopColor={tone.sparkColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        stroke={tone.sparkColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="2.6" fill={tone.sparkColor} />
    </svg>
  )
}

function StatsCards({
  stats,
  currency,
  period,
  onPeriodChange,
}: {
  stats: StatItem[]
  currency: string
  period: StatsPeriod
  onPeriodChange: (period: StatsPeriod) => void
}) {
  const { t } = useTranslationCtx()
  const [earningsHidden, setEarningsHidden] = useState(false)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end">
        <div
          role="group"
          aria-label={t('dashboard.selectPeriod')}
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
        >
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPeriodChange(p)}
              aria-pressed={period === p}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition',
                period === p
                  ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-900 dark:text-brand-300'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              {t('dashboard.' + p)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((s, i) => {
          const tone = tones[s.icon]
          const Icon = tone.Icon
          const up = s.trend >= 0
          const isEarnings = s.icon === 'earnings'
          const hidden = isEarnings && earningsHidden
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08, ease: 'easeOut' }}
              whileHover={{ y: -4, transition: { duration: 0.2, ease: 'easeOut' } }}
              className={cn(
                'group relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 pt-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.08)] transition-shadow duration-300 hover:shadow-xl dark:border-slate-700 dark:bg-slate-900',
                tone.hoverShadow
              )}
            >
              <div className={cn('pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r', tone.accent)} />
              <div className={cn('pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-3xl', tone.glow)} />
              <Icon
                aria-hidden="true"
                size={132}
                strokeWidth={1.25}
                className={cn('pointer-events-none absolute -right-5 top-1/2 -translate-y-1/2 opacity-[0.08]', tone.watermark)}
              />

              <div className="relative z-10">
                <div
                  className={cn(
                    'flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg',
                    tone.iconWrap
                  )}
                >
                  <Icon size={20} strokeWidth={2} />
                </div>

                <div className="mt-4 flex items-center gap-2 text-slate-900 dark:text-slate-100">
                  <span className="whitespace-nowrap text-3xl font-bold leading-none tracking-tight tabular-nums">
                    {isEarnings ? (
                      hidden ? (
                        <span className="tracking-[0.12em]">••••••</span>
                      ) : (
                        formatCurrency(s.value, currency)
                      )
                    ) : (
                      <AnimatedNumber value={s.value} />
                    )}
                  </span>
                  {isEarnings && (
                    <button
                      type="button"
                      onClick={() => setEarningsHidden((v) => !v)}
                      aria-label={hidden ? t('dashboard.showEarnings') : t('dashboard.hideEarnings')}
                      title={hidden ? t('dashboard.showEarnings') : t('dashboard.hideEarnings')}
                      className="text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  )}
                </div>

                <div className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t(s.label)}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ring-1',
                      up
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:ring-emerald-800'
                        : 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:ring-rose-800'
                    )}
                  >
                    {up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {up ? '+' : ''}
                    {s.trend}%
                  </span>
                  <Sparkline icon={s.icon} trend={s.trend} />
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export default memo(StatsCards)
