'use client'

import { motion } from 'framer-motion'
import { Building, CalendarCheck, ShieldCheck, Sparkles } from 'lucide-react'
import { useTranslationCtx } from '@/lib/i18n'

const highlights = [
  { icon: CalendarCheck, titleKey: 'auth.highlightBookings', textKey: 'auth.highlightBookingsText' },
  { icon: ShieldCheck, titleKey: 'auth.highlightSecure', textKey: 'auth.highlightSecureText' },
  { icon: Sparkles, titleKey: 'auth.highlightSmooth', textKey: 'auth.highlightSmoothText' },
]

export default function AuthShell({
  titleKey,
  subtitleKey,
  children,
}: {
  titleKey: string
  subtitleKey: string
  children: React.ReactNode
}) {
  const { t } = useTranslationCtx()
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-brand-950 p-12 text-white">
        <motion.div
          aria-hidden
          className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-600/40 blur-3xl"
          animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          aria-hidden
          className="absolute bottom-0 -left-20 h-80 w-80 rounded-full bg-brand-500/30 blur-3xl"
          animate={{ scale: [1.1, 1, 1.1], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 10, repeat: Infinity }}
        />

        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 flex items-center gap-3"
        >
          <div className="h-11 w-11 rounded-xl bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-600/40">
            <Building size={22} />
          </div>
          <div>
            <div className="text-lg font-semibold leading-tight">HallPro</div>
            <div className="text-[11px] text-brand-200/70">{t('app.tagline')}</div>
          </div>
        </motion.div>

        <div className="relative z-10 space-y-8">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl font-bold leading-tight max-w-md"
          >
            {t('auth.bookManageCelebrate')}
          </motion.h2>

          <div className="space-y-4">
            {highlights.map((h, i) => {
              const Icon = h.icon
              return (
                <motion.div
                  key={h.titleKey}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 + i * 0.1 }}
                  className="flex items-start gap-3"
                >
                  <div className="mt-0.5 h-9 w-9 shrink-0 rounded-lg bg-white/10 flex items-center justify-center">
                    <Icon size={17} />
                  </div>
                  <div>
                    <div className="text-sm font-medium">{t(h.titleKey)}</div>
                    <div className="text-xs text-brand-200/70">{t(h.textKey)}</div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 text-[11px] text-brand-200/50">{t('auth.copyright')}</div>
      </div>

      <div className="flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, type: 'spring', stiffness: 120, damping: 18 }}
          className="w-full max-w-sm"
        >
          <div className="lg:hidden mb-6 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand-600 flex items-center justify-center text-white">
              <Building size={20} />
            </div>
            <div className="text-base font-semibold text-slate-900">HallPro</div>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{t(titleKey)}</h1>
          <p className="mt-1 text-sm text-slate-500">{t(subtitleKey)}</p>
          <div className="mt-6">{children}</div>
        </motion.div>
      </div>
    </div>
  )
}
