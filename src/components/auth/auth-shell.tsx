'use client'

import { CalendarCheck, ShieldCheck, Sparkles } from 'lucide-react'
import BrandLogo from '@/components/layout/brand-logo'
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
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F6F7FB]">
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-[#0B1026] p-12 text-white">
        <div
          aria-hidden
          className="auth-blob-a absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-600/40 blur-3xl"
        />
        <div
          aria-hidden
          className="auth-blob-b absolute bottom-0 -left-20 h-80 w-80 rounded-full bg-brand-500/30 blur-3xl"
        />

        <div className="auth-rise relative z-10">
          <BrandLogo />
        </div>

        <div className="relative z-10 space-y-8">
          <h2
            className="auth-rise text-4xl font-bold leading-tight max-w-md"
            style={{ animationDelay: '100ms' }}
          >
            {t('auth.bookManageCelebrate')}
          </h2>

          <div className="space-y-4">
            {highlights.map((h, i) => {
              const Icon = h.icon
              return (
                <div
                  key={h.titleKey}
                  className="auth-rise flex items-start gap-3"
                  style={{ animationDelay: `${200 + i * 100}ms` }}
                >
                  <div className="mt-0.5 h-9 w-9 shrink-0 rounded-lg bg-white/10 flex items-center justify-center">
                    <Icon size={17} />
                  </div>
                  <div>
                    <div className="text-sm font-medium">{t(h.titleKey)}</div>
                    <div className="text-xs text-violet-200/60">{t(h.textKey)}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 text-[11px] text-violet-200/50">{t('auth.copyright')}</div>
      </div>

      <div className="flex items-center justify-center p-4 py-8 sm:p-6">
        <div className="auth-rise w-full max-w-sm" style={{ animationDelay: '60ms' }}>
          <div className="mb-6 flex justify-center lg:hidden">
            <div className="rounded-2xl bg-[#0B1D3A] px-5 py-4 shadow-soft">
              <BrandLogo />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{t(titleKey)}</h1>
          <p className="mt-1 text-sm text-slate-500">{t(subtitleKey)}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  )
}
