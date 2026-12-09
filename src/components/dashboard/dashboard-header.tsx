'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/field'
import { useTranslationCtx } from '@/lib/i18n'

export default function DashboardHeader() {
  const root = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const { t } = useTranslationCtx()

  useEffect(() => {
    const el = root.current
    if (!el) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let active = true
    let ctx: { revert: () => void } | undefined

    void (async () => {
      const { gsap } = await import('gsap')
      if (!active || !root.current) return
      ctx = gsap.context(() => {
        gsap.from('[data-hero-item]', {
          opacity: 0,
          y: 18,
          duration: 0.6,
          ease: 'power3.out',
          stagger: 0.12,
        })
      }, root)
    })()

    return () => {
      active = false
      ctx?.revert()
    }
  }, [])

  return (
    <div ref={root} className="flex flex-col sm:flex-row sm:items-center gap-3">
      <div data-hero-item>
        <h1 className="text-2xl font-bold text-slate-900">{t('dashboard.title')}</h1>
        <p className="text-sm text-slate-500">{t('dashboard.subtitle')}</p>
      </div>
      <Button
        onClick={() => router.push('/bookings?new=1')}
        className="sm:ml-auto"
        variant="primary"
      >
        <Plus size={16} /> {t('dashboard.newBooking')}
      </Button>
    </div>
  )
}
