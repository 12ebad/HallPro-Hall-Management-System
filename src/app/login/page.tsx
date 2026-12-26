import AuthShell from '@/components/auth/auth-shell'
import LoginForm from '@/components/auth/login-form'

export const metadata = { title: 'Galaxy Wedding Halls' }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ inactive?: string }>
}) {
  const params = await searchParams
  return (
    <AuthShell titleKey="auth.welcomeBack" subtitleKey="auth.signInSubtitle">
      <LoginForm inactive={params?.inactive === '1'} />
    </AuthShell>
  )
}
