import { cookies } from 'next/headers'
import AppShell from '@/components/layout/app-shell'
import { Providers } from '@/components/providers'
import { demoData, fetchAllData, type HallProData } from '@/lib/data'
import { createClient } from '@/lib/supabase/server'
import { hasAuthCookie } from '@/lib/supabase/session'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let initialData: HallProData = demoData()
  let userId: string | null = null
  let userEmail: string | null = null

  const cookieStore = await cookies()
  const hasSession = hasAuthCookie(cookieStore.getAll().map((c) => c.name))

  if (hasSession) {
    try {
      const supabase = await createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        userId = user.id
        userEmail = user.email ?? null
        initialData = await fetchAllData(supabase, user.id)
      }
    } catch (err) {
      // Supabase is not available — open the app with demo data.
      console.error('[app] Supabase unavailable, falling back to demo data:', err)
    }
  }

  return (
    <Providers initialData={initialData} userId={userId}>
      <AppShell userEmail={userEmail}>{children}</AppShell>
    </Providers>
  )
}
