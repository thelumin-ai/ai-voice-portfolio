import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { hasAdminJwtRole, isAdminUser } from './isAdminUser'

export { hasAdminJwtRole, isAdminUser } from './isAdminUser'
export { isSafeHttpUrl, sanitizeHref, validateImageFile } from '@/lib/url'

export const requireAdmin = cache(async () => {
  const sessionSupabase = await createClient()
  const {
    data: { user },
    error,
  } = await sessionSupabase.auth.getUser()

  if (error || !isAdminUser(user)) {
    return {
      supabase: null,
      user: null,
      hasJwtAdminRole: false,
      error: 'Unauthorized' as const,
    }
  }

  // Optional strict MFA (TOTP aal2) enforcement when enabled via env
  if (process.env.ADMIN_REQUIRE_MFA === 'true') {
    try {
      const { data: aalData } = await sessionSupabase.auth.mfa.getAuthenticatorAssuranceLevel()
      if (aalData && aalData.currentLevel !== 'aal2') {
        return {
          supabase: null,
          user: null,
          hasJwtAdminRole: false,
          error: 'MFA verification required' as const,
        }
      }
    } catch {
      return {
        supabase: null,
        user: null,
        hasJwtAdminRole: false,
        error: 'MFA verification required' as const,
      }
    }
  }

  // Once admin identity (and optional MFA) is verified above, prefer the server-only
  // service-role client when configured so admins authorized via ADMIN_EMAILS or with
  // an unrefreshed JWT never hit silent 0-row RLS reads or blocked saves.
  const dbClient = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    ? createServerSupabaseAdminClient()
    : sessionSupabase

  return {
    supabase: dbClient,
    user: user!,
    hasJwtAdminRole: hasAdminJwtRole(user),
    error: null,
  }
})

/**
 * Per-request cached unread-leads counter shared between AdminLayout (sidebar badge)
 * and DashboardPage so both don't hit the `leads` table twice in the same render.
 */
export const getAdminNewLeadsCount = cache(async (): Promise<{ count: number; error: string | null }> => {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { count: 0, error: auth.error || 'Unauthorized' }
  }

  const { count, error } = await auth.supabase
    .from('leads')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'new')

  if (error) {
    return { count: 0, error: error.message }
  }

  return { count: count ?? 0, error: null }
})
