import type { User } from '@supabase/supabase-js'

let warnedDevFallback = false

/**
 * Returns true when the user's Supabase Auth JWT carries a server-controlled
 * `app_metadata.role` of `'admin'` or `'superadmin'` (required by Postgres RLS `public.is_admin()`).
 */
export function hasAdminJwtRole(user: User | null | undefined): boolean {
  if (!user) return false
  const appRole =
    typeof user.app_metadata?.role === 'string'
      ? user.app_metadata.role.trim().toLowerCase()
      : undefined
  return appRole === 'admin' || appRole === 'superadmin'
}

/**
 * Verifies whether a Supabase authenticated user is authorized as a site administrator.
 *
 * Security model (fail-closed in production):
 * - In production, ALWAYS requires an email-confirmed user with either:
 *   1. Server-controlled `app_metadata.role` in ('admin', 'superadmin'), OR
 *   2. Exact email match in `ADMIN_EMAILS` (comma-separated).
 * - In local development only (`NODE_ENV !== 'production'`), if neither `ADMIN_EMAILS`
 *   nor `app_metadata.role` nor `ADMIN_STRICT_AUTH=true` is set, permits an authenticated
 *   user with a console warning for smooth local onboarding.
 */
export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false

  const isProd = process.env.NODE_ENV === 'production'
  const isConfirmed = Boolean(user.email_confirmed_at || user.confirmed_at)
  const appRole =
    typeof user.app_metadata?.role === 'string'
      ? user.app_metadata.role.trim().toLowerCase()
      : undefined

  // Explicit non-admin role always denied
  if (appRole && appRole !== 'admin' && appRole !== 'superadmin') {
    return false
  }

  // Server-controlled JWT app_metadata role (require confirmed email in production)
  if (appRole === 'admin' || appRole === 'superadmin') {
    return isProd ? isConfirmed : true
  }

  // Explicit email allowlist
  const rawAllowlist = process.env.ADMIN_EMAILS?.trim()
  if (rawAllowlist) {
    const allowedEmails = rawAllowlist
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)

    if (allowedEmails.length > 0) {
      const userEmail = user.email?.trim().toLowerCase()
      return Boolean(isConfirmed && userEmail && allowedEmails.includes(userEmail))
    }
  }

  // Fail closed in production or whenever strict auth is enabled
  if (isProd || process.env.ADMIN_STRICT_AUTH === 'true') {
    return false
  }

  if (!warnedDevFallback) {
    warnedDevFallback = true
    console.warn(
      '[Security] Dev-only fallback enabled. Set app_metadata.role="admin" or ADMIN_EMAILS before deploying to production.'
    )
  }

  return true
}
