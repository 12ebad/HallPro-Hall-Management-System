'use client'

import { memo } from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, CheckCircle2, Clock, XCircle, TrendingUp, TrendingDown } from 'lucide-react'
import AnimatedNumber from './animated-number'
import { useTranslationCtx } from '@/lib/i18n'

export interface StatItem {
  label: string
  value: number
  trend: number
  icon: 'total' | 'confirmed' | 'pending' | 'cancelled'
}

const tones = {
  total: {
    card: 'bg-brand-50 border-brand-100',
    iconWrap: 'bg-brand-600 text-white',
    value: 'text-brand-900',
    label: 'text-brand-700/70',
    Icon: CalendarDays,
  },
  confirmed: {
    card: 'bg-emerald-50 border-emerald-100',
    iconWrap: 'bg-emerald-500 text-white',
    value: 'text-emerald-900',
    label: 'text-emerald-700/70',
    Icon: CheckCircle2,
  },
  pending: {
    card: 'bg-amber-50 border-amber-100',
    iconWrap: 'bg-amber-500 text-white',
    value: 'text-amber-900',
    label: 'text-amber-700/70',
    Icon: Clock,
  },
  cancelled: {
    card: 'bg-rose-50 border-rose-100',
    iconWrap: 'bg-rose-500 text-white',
    value: 'text-rose-900',
    label: 'text-rose-700/70',
    Icon: XCircle,
  },
} as const

function StatsCards({ stats }: { stats: StatItem[] }) {
  const { t } = useTranslationCtx()
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {stats.map((s, i) => {
        const tone = tones[s.icon]
        const Icon = tone.Icon
        const up = s.trend >= 0
        return (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.08, ease: 'easeOut' }}
            whileHover={{ y: -4 }}
            className={`rounded-2xl border p-4 ${tone.card}`}
          >
            <div className="flex items-start justify-between">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${tone.iconWrap}`}>
                <Icon size={18} />
              </div>
              <span
                className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                  up ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {up ? '+' : ''}
                {s.trend}%
              </span>
            </div>
            <div className={`text-2xl font-bold mt-3 ${tone.value}`}>
              <AnimatedNumber value={s.value} />
            </div>
            <div className={`text-xs mt-0.5 ${tone.label}`}>{t(s.label)}</div>
          </motion.div>
        )
      })}
    </div>
  )
}

export default memo(StatsCards)
