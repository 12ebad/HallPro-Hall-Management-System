'use client'

import { HallDataProvider } from '@/lib/store'
import { ToastProvider } from '@/components/ui/toast'
import type { HallProData } from '@/lib/data'

export function Providers({
  children,
  initialData,
  userId,
}: {
  children: React.ReactNode
  initialData: HallProData
  userId: string | null
}) {
  return (
    <HallDataProvider key={userId ?? 'demo'} initialData={initialData} userId={userId}>
      <ToastProvider>{children}</ToastProvider>
    </HallDataProvider>
  )
}
