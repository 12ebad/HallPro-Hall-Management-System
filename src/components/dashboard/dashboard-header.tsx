'use client'

import { useRouter } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/field'
import { useTranslationCtx } from '@/lib/i18n'

export default function DashboardHeader() {
  const router = useRouter()
  const { t } = useTranslationCtx()

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="hero-enter">
        <h1 className="text-2xl font-bold text-slate-900">{t('nav.dashboard')}</h1>
        <p className="text-sm text-slate-500">{t('dashboard.subtitle')}</p>
      </div>
      <Button
        onClick={() => router.push('/bookings?new=1')}
        className="hero-enter sm:ml-auto"
        style={{ animationDelay: '80ms' }}
        variant="primary"
      >
        <Plus size={16} /> {t('dashboard.newBooking')}
      </Button>
    </div>
  )
}
