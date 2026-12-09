import 'server-only'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/admin'
import { invalidatePublicTags, type PublicCacheTag } from '@/lib/data/cacheTags'
import { recordAdminAuditLog } from '@/lib/server/logger'

const ALLOWED_STATUSES = new Set(['published', 'draft', 'archived'])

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

  const { error } = await auth.supabase
    .from(table)
    .update({ status, ...(extraFields || {}) })
    .eq('id', id)

  if (error) {
    console.error(`Error updating status on ${table}:`, error)
    return { error: `Failed to update status on ${table.replace(/_/g, ' ')}` }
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
