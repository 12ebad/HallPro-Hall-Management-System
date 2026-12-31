import { cookies, headers } from 'next/headers'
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

  // Middleware already verifies the session and forwards the authenticated
  // user via internal request headers, so we can skip a duplicate auth call.
  const requestHeaders = await headers()
  const forwardedUserId = requestHeaders.get('x-hallpro-user-id')
  const forwardedUserEmail = requestHeaders.get('x-hallpro-user-email')

  if (forwardedUserId) {
    try {
      const supabase = await createClient()
      const { profileRole, ...data } = await fetchAllData(supabase, forwardedUserId)
      userId = forwardedUserId
      userEmail = forwardedUserEmail || null
      initialData = data
      userRole = normalizeRole(profileRole, 'admin')
    } catch (err) {
      console.error('[app] Could not load workspace data from Supabase:', err)
      initialData = emptyData()
    }
  } else {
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
  }

  return (
    <Providers initialData={initialData} userId={userId} role={userRole}>
      <AppShell userEmail={userEmail} role={userRole}>
        {children}
      </AppShell>
    </Providers>
  )
}
