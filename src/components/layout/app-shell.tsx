'use client'

import MobileNav from '@/components/layout/mobile-nav'
import Sidebar from '@/components/layout/sidebar'
import Topbar from '@/components/layout/topbar'
import { useHallData } from '@/lib/store'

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
  userEmail,
}: {
  children: React.ReactNode
  userEmail: string | null
}) {
  return <Shell userEmail={userEmail}>{children}</Shell>
}
