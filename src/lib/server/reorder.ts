import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/admin'
import { reorderItemsSchema } from '@/lib/validations/reorder'
import { invalidatePublicTags, type PublicCacheTag } from '@/lib/data/cacheTags'
import { buildNoRowsAffectedError, formatMutationError } from '@/lib/server/adminMutations'

export type ReorderableTable =
  | 'portfolio_projects'
  | 'playground_apps'
  | 'services'
  | 'use_cases'
  | 'testimonials'
  | 'process_steps'
  | 'tech_stack'

/**
 * Shared admin reorder action helper.
 * Uses the atomic `public.reorder_table_items` RPC when migrated, and falls back
 * cleanly to verified parallel updates if the RPC has not been applied yet.
 */
export async function reorderAdminTableItems(params: {
  table: ReorderableTable
  items: { id: string; display_order: number }[]
  revalidatePaths: string[]
  tags?: PublicCacheTag[]
}): Promise<{ success?: true; error?: string }> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = reorderItemsSchema.safeParse(params.items)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid reorder payload' }
  }

  const sorted = [...parsed.data].sort((a, b) => a.display_order - b.display_order)
  const orderedIds = sorted.map((item) => item.id)

  // Prefer single atomic RPC call
  const rpcRes = await auth.supabase.rpc('reorder_table_items', {
    target_table: params.table,
    ordered_ids: orderedIds,
  })

  if (rpcRes.error) {
    // Graceful fallback if master migration RPC hasn't been executed yet
    const results = await Promise.all(
      parsed.data.map((item) =>
        auth.supabase!
          .from(params.table)
          .update({ display_order: item.display_order })
          .eq('id', item.id)
          .select('id')
      )
    )
    const failed = results.find((r) => r.error)
    if (failed?.error) {
      console.error(`Error reordering ${params.table}:`, failed.error)
      return { error: formatMutationError('Failed to update display order', failed.error) }
    }
    const zeroRows = results.find((r) => !r.data || r.data.length === 0)
    if (zeroRows) {
      return { error: buildNoRowsAffectedError('Display order update') }
    }
  }

  if (params.tags?.length) {
    invalidatePublicTags(...params.tags)
  }
  for (const path of params.revalidatePaths) {
    revalidatePath(path)
  }

  return { success: true }
}
