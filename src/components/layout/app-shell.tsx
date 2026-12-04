'use client'

import MobileNav from '@/components/layout/mobile-nav'
import Sidebar from '@/components/layout/sidebar'
import Topbar from '@/components/layout/topbar'
import { ToastProvider } from '@/components/ui/toast'
import { HallDataProvider, useHallData } from '@/lib/store'
import type { HallProData } from '@/lib/data'

function Shell({ children, userEmail }: { children: React.ReactNode; userEmail: string | null }) {
  const { settings } = useHallData()
  return (
    <div className="min-h-screen flex">
      <Sidebar businessName={settings.business_name} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar businessName={settings.business_name} userEmail={userEmail} />
        <main className="flex-1 min-w-0 pb-16 md:pb-0">{children}</main>
      </div>
      <MobileNav />
    </div>
  )
}

export default function AppShell({
  children,
  initialData,
  userId,
  userEmail,
}: {
  children: React.ReactNode
  initialData: HallProData
  userId: string | null
  userEmail: string | null
}) {
  return (
    <HallDataProvider key={userId ?? 'demo'} initialData={initialData} userId={userId}>
      <ToastProvider>
        <Shell userEmail={userEmail}>{children}</Shell>
      </ToastProvider>
    </HallDataProvider>
  )
}
