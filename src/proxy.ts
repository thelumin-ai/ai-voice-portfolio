import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isAdminUser } from '@/lib/auth/admin'

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const requestId = request.headers.get('x-request-id') || crypto.randomUUID()

  // Only enforce auth on /admin routes; public routes pass through immediately
  if (!pathname.startsWith('/admin')) {
    const res = NextResponse.next()
    res.headers.set('x-request-id', requestId)
    return res
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Gracefully handle missing Supabase env vars instead of crashing with HTTP 500
  if (!supabaseUrl || !supabaseAnonKey) {
    if (pathname !== '/admin/login') {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      const redirectRes = NextResponse.redirect(url)
      redirectRes.headers.set('x-request-id', requestId)
      return redirectRes
    }
    const res = NextResponse.next()
    res.headers.set('x-request-id', requestId)
    return res
  }

  let supabaseResponse = NextResponse.next({
    request,
  })
  supabaseResponse.headers.set('x-request-id', requestId)

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({
          request,
        })
        supabaseResponse.headers.set('x-request-id', requestId)
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  let user = null
  let mfaSatisfied = true
  try {
    const { data } = await supabase.auth.getUser()
    user = data.user
    if (user && process.env.ADMIN_REQUIRE_MFA === 'true') {
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      mfaSatisfied = aalData?.currentLevel === 'aal2'
    }
  } catch (err) {
    console.error('Proxy Supabase auth error:', err)
    if (process.env.ADMIN_REQUIRE_MFA === 'true') {
      mfaSatisfied = false
    }
  }

  const authorizedAdmin = isAdminUser(user) && mfaSatisfied

  const redirectWithCookies = (targetPath: string) => {
    const url = request.nextUrl.clone()
    url.pathname = targetPath
    const redirectResponse = NextResponse.redirect(url)
    redirectResponse.headers.set('x-request-id', requestId)
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie)
    })
    return redirectResponse
  }

  // Unauthenticated or non-admin users accessing /admin/* (except /admin/login)
  if (!authorizedAdmin && pathname !== '/admin/login') {
    return redirectWithCookies('/admin/login')
  }

  // Authorized admin accessing /admin/login or /admin root -> redirect to dashboard
  if (authorizedAdmin && (pathname === '/admin/login' || pathname === '/admin')) {
    return redirectWithCookies('/admin/dashboard')
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/admin/:path*'],
}
