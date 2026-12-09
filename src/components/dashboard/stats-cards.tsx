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
    iconWrap: 'bg-brand-600 text-white',
    value: 'text-slate-900 dark:text-slate-100',
    label: 'text-slate-500 dark:text-slate-400',
    Icon: CalendarDays,
  },
  confirmed: {
    iconWrap: 'bg-emerald-500 text-white',
    value: 'text-slate-900 dark:text-slate-100',
    label: 'text-slate-500 dark:text-slate-400',
    Icon: CheckCircle2,
  },
  pending: {
    iconWrap: 'bg-amber-500 text-white',
    value: 'text-slate-900 dark:text-slate-100',
    label: 'text-slate-500 dark:text-slate-400',
    Icon: Clock,
  },
  cancelled: {
    iconWrap: 'bg-rose-500 text-white',
    value: 'text-slate-900 dark:text-slate-100',
    label: 'text-slate-500 dark:text-slate-400',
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
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between">
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${tone.iconWrap}`}>
                <Icon size={18} />
              </div>
              <span
                className={`flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full ${
                  up ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                }`}
              >
                {up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                {up ? '+' : ''}
                {s.trend}%
              </span>
            </div>
            <div className={`text-3xl font-bold mt-2 ${tone.value}`}>
              <AnimatedNumber value={s.value} />
            </div>
            <div className={`text-xs mt-1 ${tone.label}`}>{t(s.label)}</div>
          </motion.div>
        )
      })}
    </div>
  )
}

export default memo(StatsCards)
