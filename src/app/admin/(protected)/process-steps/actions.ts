'use server'

import { processStepSchema, ProcessStepFormValues } from '@/lib/validations/processStep'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { reorderAdminTableItems } from '@/lib/server/reorder'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  updateAdminRowStatus,
} from '@/lib/server/adminMutations'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { DEFAULT_PROCESS_STEPS_SEED } from '@/lib/content/defaults'
import { isLegacyVoiceOnlyProcessStep } from '@/lib/content/polish'
import { revalidatePath } from 'next/cache'

export async function getProcessSteps() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('process_steps')
    .select('*')
    .order('display_order', { ascending: true })

  if (error) {
    console.error('Error fetching process steps:', error)
    return { error: 'Failed to fetch process steps' }
  }

  return { data }
}

export async function getProcessStep(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('process_steps')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching process step:', error)
    return { error: 'Failed to fetch process step' }
  }

  return { data }
}

export async function createProcessStep(data: ProcessStepFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = processStepSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid process step data' }
  }

  const validatedData = parsed.data

  const { data: created, error } = await auth.supabase
    .from('process_steps')
    .insert([
      {
        title: validatedData.title,
        description: validatedData.description,
        icon_url: validatedData.icon_url,
        status: validatedData.status,
        display_order: validatedData.display_order,
      },
    ])
    .select('id')

  if (error) {
    console.error('Error creating process step:', error)
    return { error: formatMutationError('Failed to create process step', error) }
  }

  if (!created || created.length === 0) {
    return { error: buildNoRowsAffectedError('Creating process step') }
  }

  invalidatePublicTags(CACHE_TAGS.processSteps)
  revalidatePath('/admin/process-steps')
  revalidatePath('/')
  return { success: true }
}

export async function updateProcessStep(id: string, data: ProcessStepFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = processStepSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid process step data' }
  }

  const validatedData = parsed.data

  const { data: current } = await auth.supabase
    .from('process_steps')
    .select('icon_url')
    .eq('id', id)
    .maybeSingle()

  const { data: updated, error } = await auth.supabase
    .from('process_steps')
    .update({
      title: validatedData.title,
      description: validatedData.description,
      icon_url: validatedData.icon_url,
      status: validatedData.status,
      display_order: validatedData.display_order,
    })
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error updating process step:', error)
    return { error: formatMutationError('Failed to update process step', error) }
  }

  if (!updated || updated.length === 0) {
    return { error: buildNoRowsAffectedError('Updating process step') }
  }

  if (current?.icon_url && current.icon_url !== (validatedData.icon_url || '')) {
    await deleteStorageFileByUrl(auth.supabase, current.icon_url)
  }

  invalidatePublicTags(CACHE_TAGS.processSteps)
  revalidatePath('/admin/process-steps')
  revalidatePath('/')
  return { success: true }
}

export async function deleteProcessStep(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: current } = await auth.supabase
    .from('process_steps')
    .select('icon_url')
    .eq('id', id)
    .maybeSingle()

  const { data: deleted, error } = await auth.supabase
    .from('process_steps')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting process step:', error)
    return { error: formatMutationError('Failed to delete process step', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting process step') }
  }

  if (current?.icon_url) {
    await deleteStorageFileByUrl(auth.supabase, current.icon_url)
  }

  invalidatePublicTags(CACHE_TAGS.processSteps)
  revalidatePath('/admin/process-steps')
  revalidatePath('/')
  return { success: true }
}

export async function updateProcessStepOrder(items: { id: string; display_order: number }[]) {
  return reorderAdminTableItems({
    table: 'process_steps',
    items,
    revalidatePaths: ['/admin/process-steps', '/'],
    tags: [CACHE_TAGS.processSteps],
  })
}

export async function seedDefaultProcessSteps() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: existingRows, error: fetchError } = await auth.supabase
    .from('process_steps')
    .select('id, title, display_order')

  if (fetchError) {
    return { error: 'Failed to read existing process steps' }
  }

  const existingTitles = new Set(
    (existingRows || [])
      .map((r) => (typeof r.title === 'string' ? r.title.trim().toLowerCase() : ''))
      .filter(Boolean)
  )
  const maxOrder = (existingRows || []).reduce(
    (max, r) =>
      typeof r.display_order === 'number' && r.display_order > max ? r.display_order : max,
    -1
  )

  const missingDefaults = DEFAULT_PROCESS_STEPS_SEED.filter(
    (item) => !existingTitles.has(item.title.trim().toLowerCase())
  ).map((item, idx) => ({
    title: item.title,
    description: item.description,
    icon_url: item.icon_url,
    status: item.status,
    display_order: maxOrder + 1 + idx,
  }))

  if (missingDefaults.length === 0) {
    return { success: true, added: 0 }
  }

  const { error: insertError } = await auth.supabase
    .from('process_steps')
    .insert(missingDefaults)

  if (insertError) {
    console.error('Error seeding process steps:', insertError)
    return { error: 'Failed to import default process steps' }
  }

  invalidatePublicTags(CACHE_TAGS.processSteps)
  revalidatePath('/admin/process-steps')
  revalidatePath('/')
  return { success: true, added: missingDefaults.length }
}

export async function upgradeLegacyProcessSteps() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: existingRows, error: fetchError } = await auth.supabase
    .from('process_steps')
    .select('id, title, description, display_order')
    .order('display_order', { ascending: true })

  if (fetchError) {
    return { error: 'Failed to read existing process steps' }
  }

  const legacyRows = (existingRows || []).filter((r) => isLegacyVoiceOnlyProcessStep(r))
  if (legacyRows.length === 0) {
    return { success: true, added: 0 }
  }

  let updated = 0
  for (let i = 0; i < legacyRows.length && i < DEFAULT_PROCESS_STEPS_SEED.length; i++) {
    const row = legacyRows[i]
    const nextStep = DEFAULT_PROCESS_STEPS_SEED[i]
    const { error } = await auth.supabase
      .from('process_steps')
      .update({
        title: nextStep.title,
        description: nextStep.description,
        icon_url: nextStep.icon_url,
        status: nextStep.status,
      })
      .eq('id', row.id)

    if (!error) {
      updated += 1
    }
  }

  invalidatePublicTags(CACHE_TAGS.processSteps)
  revalidatePath('/admin/process-steps')
  revalidatePath('/admin/dashboard')
  revalidatePath('/')
  return { success: true, added: updated }
}

export async function setProcessStepStatus(
  id: string,
  status: 'published' | 'draft' | 'archived'
) {
  return updateAdminRowStatus({
    table: 'process_steps',
    id,
    status,
    revalidatePaths: ['/admin/process-steps', '/'],
    tags: [CACHE_TAGS.processSteps],
  })
}
