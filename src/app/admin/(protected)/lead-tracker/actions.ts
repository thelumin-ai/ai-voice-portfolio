'use server'

import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/admin'
import { recordAdminAuditLog } from '@/lib/server/logger'
import { buildNoRowsAffectedError, formatMutationError } from '@/lib/server/adminMutations'
import { revalidatePath } from 'next/cache'

const leadDetailsSchema = z.object({
  status: z.enum(['new', 'contacted', 'closed']).optional(),
  notes: z.string().trim().max(5000).optional(),
  next_follow_up_at: z.string().trim().max(64).optional().nullable(),
  estimated_value: z.number().finite().min(0).max(10_000_000).optional().nullable(),
})

const bulkIdsSchema = z.array(z.string().uuid()).min(1).max(100)

export async function getLeads() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500)

  if (error) {
    console.error('Error fetching leads:', error)
    return { error: 'Failed to fetch leads' }
  }

  return { data }
}

export async function updateLeadStatus(id: string, status: 'new' | 'contacted' | 'closed') {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  if (!['new', 'contacted', 'closed'].includes(status)) {
    return { error: 'Invalid lead status' }
  }

  const { data: updated, error } = await auth.supabase
    .from('leads')
    .update({ status })
    .eq('id', id)
    .select('id')
  if (error) {
    console.error('Error updating lead status:', error)
    return { error: formatMutationError('Failed to update lead status', error) }
  }
  if (!updated || updated.length === 0) {
    return { error: buildNoRowsAffectedError('Updating lead status') }
  }

  revalidatePath('/admin/lead-tracker')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin', 'layout')
  return { success: true }
}

export async function updateLeadDetails(
  id: string,
  payload: z.infer<typeof leadDetailsSchema>
) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = leadDetailsSchema.safeParse(payload)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid lead details' }
  }

  const updateBody: Record<string, unknown> = {}
  if (parsed.data.status !== undefined) updateBody.status = parsed.data.status
  if (parsed.data.notes !== undefined) updateBody.notes = parsed.data.notes
  if (parsed.data.next_follow_up_at !== undefined) {
    updateBody.next_follow_up_at = parsed.data.next_follow_up_at || null
  }
  if (parsed.data.estimated_value !== undefined) {
    updateBody.estimated_value = parsed.data.estimated_value
  }

  const { data: updated, error } = await auth.supabase
    .from('leads')
    .update(updateBody)
    .eq('id', id)
    .select('id')
  if (error) {
    if (/column .* does not exist/i.test(error.message || '')) {
      return {
        error:
          'CRM columns (notes, follow-up date, deal value) require running the latest SQL migration in Supabase.',
      }
    }
    console.error('Error updating lead details:', error)
    return { error: formatMutationError('Failed to update lead details', error) }
  }
  if (!updated || updated.length === 0) {
    return { error: buildNoRowsAffectedError('Updating lead details') }
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'leads.update_details',
    resourceType: 'leads',
    resourceId: id,
  })

  revalidatePath('/admin/lead-tracker')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin', 'layout')
  return { success: true }
}

export async function bulkUpdateLeadStatus(
  ids: string[],
  status: 'new' | 'contacted' | 'closed'
) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsedIds = bulkIdsSchema.safeParse(ids)
  if (!parsedIds.success || !['new', 'contacted', 'closed'].includes(status)) {
    return { error: 'Invalid bulk update request' }
  }

  const { data: updated, error } = await auth.supabase
    .from('leads')
    .update({ status })
    .in('id', parsedIds.data)
    .select('id')

  if (error) {
    console.error('Error bulk updating leads:', error)
    return { error: formatMutationError('Failed to update selected leads', error) }
  }
  if (!updated || updated.length === 0) {
    return { error: buildNoRowsAffectedError('Bulk updating leads') }
  }

  revalidatePath('/admin/lead-tracker')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin', 'layout')
  return { success: true, count: updated.length }
}

export async function bulkDeleteLeads(ids: string[]) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsedIds = bulkIdsSchema.safeParse(ids)
  if (!parsedIds.success) {
    return { error: 'Invalid lead selection' }
  }

  const { data: deleted, error } = await auth.supabase
    .from('leads')
    .delete()
    .in('id', parsedIds.data)
    .select('id')
  if (error) {
    console.error('Error bulk deleting leads:', error)
    return { error: formatMutationError('Failed to delete selected leads', error) }
  }
  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Bulk deleting leads') }
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'leads.bulk_delete',
    resourceType: 'leads',
    metadata: { count: deleted.length },
  })

  revalidatePath('/admin/lead-tracker')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin', 'layout')
  return { success: true, count: deleted.length }
}

export async function deleteLead(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: deleted, error } = await auth.supabase
    .from('leads')
    .delete()
    .eq('id', id)
    .select('id')
  if (error) {
    console.error('Error deleting lead:', error)
    return { error: formatMutationError('Failed to delete lead', error) }
  }
  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting lead') }
  }

  revalidatePath('/admin/lead-tracker')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin', 'layout')
  return { success: true }
}
