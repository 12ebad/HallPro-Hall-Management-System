'use client'

import { useEffect, useState } from 'react'
import MobileNav from '@/components/layout/mobile-nav'
import Sidebar from '@/components/layout/sidebar'
import Topbar from '@/components/layout/topbar'
import {
  applyDarkMode,
  defaultProfile,
  loadPreferences,
  loadProfile,
  PROFILE_UPDATED_EVENT,
  type ProfileSettings,
} from '@/lib/preferences'
import type { UserRole } from '@/lib/types'

function Shell({
  children,
  userEmail,
  role,
}: {
  children: React.ReactNode
  userEmail: string | null
  role: UserRole
}) {
  const [profile, setProfile] = useState<ProfileSettings>(defaultProfile)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    const syncProfile = () => setProfile(loadProfile())
    const syncTheme = () => applyDarkMode(loadPreferences().darkMode)
    syncProfile()
    syncTheme()
    window.addEventListener(PROFILE_UPDATED_EVENT, syncProfile)
    window.addEventListener('storage', syncProfile)
    window.addEventListener('storage', syncTheme)
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, syncProfile)
      window.removeEventListener('storage', syncProfile)
      window.removeEventListener('storage', syncTheme)
    }
  }, [])

  return (
    <div className="min-h-screen flex bg-[#F6F7FB] dark:bg-[#0B1020]">
      {sidebarOpen && <Sidebar profileName={profile.name} photo={profile.photo} role={role} />}
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          userEmail={userEmail}
          profileName={profile.name}
          photo={profile.photo}
          role={role}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
        />
        <main className="flex-1 min-w-0 pb-24 md:pb-0">{children}</main>
      </div>
      <MobileNav role={role} />
    </div>
  )
}

export default function AppShell({
  children,
  userEmail,
  role,
}: {
  children: React.ReactNode
  userEmail: string | null
  role: UserRole
}) {
  return (
    <Shell userEmail={userEmail} role={role}>
      {children}
    </Shell>
  )
}
