import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { canAccessPath, normalizeRole } from '@/lib/permissions'
import type { UserRole } from '@/lib/types'

const PROFILE_COOKIE = 'hallpro_profile_meta_v1'
const PROFILE_TTL_SECONDS = 60
const USER_ID_HEADER = 'x-hallpro-user-id'
const USER_EMAIL_HEADER = 'x-hallpro-user-email'

interface CachedProfile {
  uid: string
  role: UserRole
  active: boolean
  exp: number
}

let hmacKeyPromise: Promise<CryptoKey> | null = null
let hmacKeySecret = ''

function getHmacKey(): Promise<CryptoKey> {
  const secret =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'hallpro-profile-cache'
  if (!hmacKeyPromise || hmacKeySecret !== secret) {
    hmacKeySecret = secret
    hmacKeyPromise = crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
  }
  return hmacKeyPromise
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function encodeProfileCookie(profile: CachedProfile): Promise<string> {
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify(profile)))
  const key = await getHmacKey()
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
  return `${payload}.${base64UrlEncode(new Uint8Array(signature))}`
}

async function readProfileCookie(request: NextRequest, uid: string): Promise<CachedProfile | null> {
  const raw = request.cookies.get(PROFILE_COOKIE)?.value
  if (!raw) return null
  const [payload, signature] = raw.split('.')
  if (!payload || !signature) return null
  try {
    const key = await getHmacKey()
    const expected = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))
    if (!safeEqual(signature, base64UrlEncode(new Uint8Array(expected)))) return null
    const parsed = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload))) as CachedProfile
    if (!parsed || parsed.uid !== uid) return null
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null
    if (parsed.role !== 'admin' && parsed.role !== 'manager' && parsed.role !== 'staff') return null
    if (typeof parsed.active !== 'boolean') return null
    return parsed
  } catch {
    return null
  }
}

function forwardResponse(
  request: NextRequest,
  current: NextResponse,
  userId: string,
  userEmail: string
): NextResponse {
  const headers = new Headers(request.headers)
  headers.delete(USER_ID_HEADER)
  headers.delete(USER_EMAIL_HEADER)
  headers.set(USER_ID_HEADER, userId)
  if (userEmail) headers.set(USER_EMAIL_HEADER, userEmail)
  const next = NextResponse.next({ request: { headers } })
  current.cookies.getAll().forEach((cookie) => next.cookies.set(cookie))
  return next
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })
  const { pathname } = request.nextUrl
  const isLoginPage = pathname === '/login' || pathname.startsWith('/login/')

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  function redirectTo(target: string, search = '') {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = target
    redirectUrl.search = search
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

    // Verify the JWT locally with cached JWKS (a few ms) instead of a network
    // round-trip on every request. If verification fails (e.g. an expired
    // access token), fall back to getUser() so Supabase can refresh the session.
    let user: { id: string; email?: string | null } | null = null
    const { data: claimsData } = await supabase.auth.getClaims()
    const claimsSub = claimsData?.claims?.sub
    if (typeof claimsSub === 'string' && claimsSub) {
      user = {
        id: claimsSub,
        email: typeof claimsData?.claims?.email === 'string' ? claimsData.claims.email : null,
      }
    } else {
      const {
        data: { user: fetchedUser },
      } = await supabase.auth.getUser()
      if (fetchedUser) user = { id: fetchedUser.id, email: fetchedUser.email ?? null }
    }

    if (!user && !isLoginPage) {
      return redirectTo('/login')
    }

    if (user && isLoginPage) {
      return redirectTo('/')
    }

    if (user) {
      response = forwardResponse(request, response, user.id, user.email ?? '')

      let profile = await readProfileCookie(request, user.id)
      const needsCacheCookie = !profile
      if (!profile) {
        const { data: profileRow } = await supabase
          .from('profiles')
          .select('role, is_active')
          .eq('id', user.id)
          .maybeSingle()
        const row = profileRow as { role?: unknown; is_active?: unknown } | null
        profile = {
          uid: user.id,
          role: normalizeRole(row?.role, 'admin'),
          active: row?.is_active !== false,
          exp: Math.floor(Date.now() / 1000) + PROFILE_TTL_SECONDS,
        }
      }

      if (!profile.active) {
        await supabase.auth.signOut()
        const inactiveResponse = redirectTo('/login', '?inactive=1')
        inactiveResponse.cookies.delete(PROFILE_COOKIE)
        return inactiveResponse
      }

      if (needsCacheCookie) {
        response.cookies.set(PROFILE_COOKIE, await encodeProfileCookie(profile), {
          httpOnly: true,
          sameSite: 'lax',
          secure: request.nextUrl.protocol === 'https:',
          path: '/',
          maxAge: PROFILE_TTL_SECONDS,
        })
      }

      if (!isLoginPage && !canAccessPath(profile.role, pathname)) {
        const target =
          profile.role === 'staff'
            ? pathname.startsWith('/settings')
              ? '/settings'
              : '/bookings'
            : pathname.startsWith('/settings')
              ? '/settings'
              : '/dashboard'
        return redirectTo(target)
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
