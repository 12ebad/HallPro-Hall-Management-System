'use client'

import { useTranslationCtx } from '@/lib/i18n'

export default function Loading() {
  const { t } = useTranslationCtx()
  return (
    <div className="min-h-screen grid place-items-center bg-[#f6f5fb]">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
        {t('loading.app')}
      </div>
    </div>
  )
}
