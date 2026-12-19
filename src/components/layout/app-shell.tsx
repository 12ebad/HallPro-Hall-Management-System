'use client'

import { useEffect, useState } from 'react'
import MobileNav from '@/components/layout/mobile-nav'
import Sidebar from '@/components/layout/sidebar'
import Topbar from '@/components/layout/topbar'
import {
  defaultProfile,
  loadProfile,
  PROFILE_UPDATED_EVENT,
  type ProfileSettings,
} from '@/lib/preferences'
import { useHallData } from '@/lib/store'

function Shell({ children, userEmail }: { children: React.ReactNode; userEmail: string | null }) {
  const { settings } = useHallData()
  const [profile, setProfile] = useState<ProfileSettings>(defaultProfile)

  useEffect(() => {
    const syncProfile = () => setProfile(loadProfile())
    syncProfile()
    window.addEventListener(PROFILE_UPDATED_EVENT, syncProfile)
    window.addEventListener('storage', syncProfile)
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, syncProfile)
      window.removeEventListener('storage', syncProfile)
    }
  }, [])

  return (
    <div className="min-h-screen flex">
      <Sidebar businessName={settings.business_name} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          businessName={settings.business_name}
          userEmail={userEmail}
          profileName={profile.name}
          photo={profile.photo}
        />
        <main className="flex-1 min-w-0 pb-24 md:pb-0">{children}</main>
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
