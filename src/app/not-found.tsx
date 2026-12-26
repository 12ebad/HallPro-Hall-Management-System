'use client'

import Link from 'next/link'
import BrandLogo from '@/components/layout/brand-logo'
import { useTranslationCtx } from '@/lib/i18n'

export default function NotFound() {
  const { t } = useTranslationCtx()
  return (
    <div className="min-h-screen grid place-items-center bg-[#f6f5fb] px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto flex justify-center">
          <div className="rounded-2xl bg-[#0B1D3A] px-5 py-4 shadow-soft">
            <BrandLogo />
          </div>
        </div>
        <h1 className="mt-5 text-3xl font-bold text-slate-900">{t('error.pageNotFound')}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {t('error.pageNotFoundText')}
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
        >
          {t('common.backToDashboard')}
        </Link>
      </div>
    </div>
  )
}
