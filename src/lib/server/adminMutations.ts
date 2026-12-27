import 'server-only'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/admin'
import { invalidatePublicTags, type PublicCacheTag } from '@/lib/data/cacheTags'
import { recordAdminAuditLog } from '@/lib/server/logger'

const ALLOWED_STATUSES = new Set(['published', 'draft', 'archived'])

/**
 * Clear, actionable error when a Supabase UPDATE/DELETE/UPSERT succeeds with HTTP 204
 * yet modifies 0 rows (commonly caused by RLS blocking writes when SUPABASE_SERVICE_ROLE_KEY
 * is unset and the session JWT lacks `app_metadata.role = "admin"`, or when the row no longer exists).
 */
export function buildNoRowsAffectedError(actionLabel: string): string {
  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim())
  if (!hasServiceRole) {
    return `${actionLabel} did not commit (0 rows affected). Set SUPABASE_SERVICE_ROLE_KEY in your environment or assign app_metadata.role = "admin" to your Supabase user and sign in again.`
  }
  return `${actionLabel} did not commit because the record was not found or was already removed. Refresh the page and try again.`
}

/**
 * Formats a database mutation error clearly while avoiding raw secret leaks.
 */
export function formatMutationError(
  fallbackMessage: string,
  error?: { message?: string | null; code?: string | null } | null
): string {
  const msg = (error?.message || '').trim()
  if (/row-level security|permission denied|violates row-level/i.test(msg)) {
    return `${fallbackMessage}: blocked by Supabase RLS policy. Ensure SUPABASE_SERVICE_ROLE_KEY is configured in Vercel or your user has app_metadata.role = "admin".`
  }
  if (/column .* does not exist|schema cache/i.test(msg)) {
    return `${fallbackMessage}: database schema is missing a column (${msg}). Run the latest SQL migration in Supabase.`
  }
  return fallbackMessage
}

export function isMissingColumnError(message?: string | null, columnName?: string): boolean {
  if (!message) return false
  const lower = message.toLowerCase()
  const mentionsMissing = lower.includes('column') || lower.includes('schema cache')
  if (!mentionsMissing) return false
  if (!columnName) return true
  return lower.includes(columnName.toLowerCase())
}

export async function updateAdminRowStatus({
  table,
  id,
  status,
  revalidatePaths,
  tags,
  extraFields,
}: {
  table:
    | 'services'
    | 'portfolio_projects'
    | 'playground_apps'
    | 'blog_posts'
    | 'testimonials'
    | 'use_cases'
    | 'process_steps'
    | 'tech_stack'
  id: string
  status: 'published' | 'draft' | 'archived'
  revalidatePaths: string[]
  tags: PublicCacheTag[]
  extraFields?: Record<string, unknown>
}) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  if (!id || !ALLOWED_STATUSES.has(status)) {
    return { error: 'Invalid status update request' }
  }

  const { data: updatedRows, error } = await auth.supabase
    .from(table)
    .update({ status, ...(extraFields || {}) })
    .eq('id', id)
    .select('id')

  if (error) {
    console.error(`Error updating status on ${table}:`, error)
    return { error: formatMutationError(`Failed to update status on ${table.replace(/_/g, ' ')}`, error) }
  }

  if (!updatedRows || updatedRows.length === 0) {
    return { error: buildNoRowsAffectedError('Status update') }
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: `${table}.set_status`,
    resourceType: table,
    resourceId: id,
    metadata: { status },
  })

  invalidatePublicTags(...tags)
  for (const path of revalidatePaths) {
    revalidatePath(path)
  }

  return { success: true, status }
}
