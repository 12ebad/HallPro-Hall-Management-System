import { cookies } from 'next/headers'
import AppShell from '@/components/layout/app-shell'
import { Providers } from '@/components/providers'
import { demoData, fetchAllData, type HallProData } from '@/lib/data'
import { createClient } from '@/lib/supabase/server'
import { hasAuthCookie } from '@/lib/supabase/session'
import { normalizeRole } from '@/lib/permissions'
import type { UserRole } from '@/lib/types'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let initialData: HallProData = demoData()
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
        const data = await fetchAllData(supabase, user.id)
        userId = user.id
        userEmail = user.email ?? null
        initialData = data

        const { data: profileRow } = await supabase
          .from('profiles')
          .select('role, is_active, full_name')
          .eq('id', user.id)
          .maybeSingle()
        if (profileRow) {
          // Keep existing installs working if the team migration has not run yet.
          userRole = normalizeRole((profileRow as { role?: unknown }).role, 'admin')
        }
      }
    } catch (err) {
      // Supabase is not available — fall back to demo mode consistently.
      console.error('[app] Supabase unavailable, falling back to demo data:', err)
      userId = null
      userEmail = null
      initialData = demoData()
    }
  }

  return (
    <Providers initialData={initialData} userId={userId} role={userRole}>
      <AppShell userEmail={userEmail}>{children}</AppShell>
    </Providers>
  )
}
