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
    <AuthShell titleKey="auth.welcomeBack" subtitleKey="auth.signInSubtitle">
      <LoginForm redirectTo={redirect ?? '/dashboard'} />
    </AuthShell>
  )
}
