import { cookies } from 'next/headers'
import AppShell from '@/components/layout/app-shell'
import { Providers } from '@/components/providers'
import { emptyData, fetchAllData, type HallProData } from '@/lib/data'
import { createClient } from '@/lib/supabase/server'
import { hasAuthCookie } from '@/lib/supabase/session'
import { normalizeRole } from '@/lib/permissions'
import type { UserRole } from '@/lib/types'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let initialData: HallProData = emptyData()
  let userId: string | null = null
  let userEmail: string | null = null
  let userRole: UserRole = 'admin'

  const cookieStore = await cookies()
  const hasSession = hasAuthCookie(cookieStore.getAll().map((c) => c.name))

  if (hasSession) {
    try {
      const supabase = await createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { profileRole, ...data } = await fetchAllData(supabase, user.id)
        userId = user.id
        userEmail = user.email ?? null
        initialData = data
        userRole = normalizeRole(profileRole, 'admin')
      }
    } catch (err) {
      console.error('[app] Could not load workspace data from Supabase:', err)
      initialData = emptyData()
    }
  }

  return (
    <Providers initialData={initialData} userId={userId} role={userRole}>
      <AppShell userEmail={userEmail} role={userRole}>
        {children}
      </AppShell>
    </Providers>
  )
}
