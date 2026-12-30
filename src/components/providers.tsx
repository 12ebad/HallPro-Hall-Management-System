'use client'

import { HallDataProvider } from '@/lib/store'
import { ToastProvider } from '@/components/ui/toast'
import type { HallProData } from '@/lib/data'
import type { UserRole } from '@/lib/types'

export function Providers({
  children,
  initialData,
  userId,
  role,
}: {
  children: React.ReactNode
  initialData: HallProData
  userId: string | null
  role?: UserRole
}) {
  return (
    <HallDataProvider key={userId ?? 'guest'} initialData={initialData} userId={userId} role={role}>
      <ToastProvider>{children}</ToastProvider>
    </HallDataProvider>
  )
}
