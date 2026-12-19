import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { canAccessPath, normalizeRole } from '@/lib/permissions'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })
  const { pathname } = request.nextUrl
  const isLoginPage = pathname === '/login' || pathname.startsWith('/login/')

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  function redirectTo(target: string) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = target
    redirectUrl.search = ''
    const redirectResponse = NextResponse.redirect(redirectUrl)
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie))
    return redirectResponse
  }

  if (!url || !key) {
    return isLoginPage ? response : redirectTo('/login')
  }

  try {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    })

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user && !isLoginPage) {
      return redirectTo('/login')
    }

    if (user && isLoginPage) {
      return redirectTo('/')
    }

    if (user && !isLoginPage) {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('role, is_active')
        .eq('id', user.id)
        .maybeSingle()

      if (profileRow) {
        const profile = profileRow as { role?: unknown; is_active?: unknown }
        if (profile.is_active === false) {
          await supabase.auth.signOut()
          const redirectUrl = request.nextUrl.clone()
          redirectUrl.pathname = '/login'
          redirectUrl.search = '?inactive=1'
          const inactiveResponse = NextResponse.redirect(redirectUrl)
          response.cookies.getAll().forEach((cookie) => inactiveResponse.cookies.set(cookie))
          return inactiveResponse
        }

        const role = normalizeRole(profile.role, 'admin')
        if (!canAccessPath(role, pathname)) {
          const target =
            role === 'staff'
              ? pathname.startsWith('/settings')
                ? '/settings'
                : '/bookings'
              : pathname.startsWith('/settings')
                ? '/settings'
                : '/dashboard'
          return redirectTo(target)
        }
      }
    }
  } catch (err) {
    console.error('[middleware] auth check failed:', err)
    if (!isLoginPage) {
      return redirectTo('/login')
    }
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
