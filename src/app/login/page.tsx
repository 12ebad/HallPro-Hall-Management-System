import AuthShell from '@/components/auth/auth-shell'
import LoginForm from '@/components/auth/login-form'

export const metadata = { title: 'Sign in — HallPro' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>
}) {
  const { redirect } = await searchParams
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage your halls and bookings.">
      <LoginForm redirectTo={redirect ?? '/dashboard'} />
    </AuthShell>
  )
}
