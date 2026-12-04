'use client'

import { useEffect } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/field'
import { useTranslationCtx } from '@/lib/i18n'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useTranslationCtx()
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen grid place-items-center bg-[#f6f5fb] px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-600/30">
          <AlertTriangle size={26} />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">{t('error.somethingWentWrong')}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {t('error.unexpected')}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button onClick={reset}>{t('common.tryAgain')}</Button>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            {t('common.reload')}
          </Button>
        </div>
      </div>
    </div>
  )
}
