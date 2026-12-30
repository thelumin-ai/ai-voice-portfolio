'use server'

import { serviceSchema, ServiceFormValues } from '@/lib/validations/service'
import { requireAdmin } from '@/lib/auth/admin'
import { reorderAdminTableItems } from '@/lib/server/reorder'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  isMissingColumnError,
  updateAdminRowStatus,
} from '@/lib/server/adminMutations'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { DEFAULT_SERVICES_SEED } from '@/lib/content/defaults'
import { revalidatePath } from 'next/cache'

function isMissingLinkColumnError(message?: string): boolean {
  if (!message) return false
  const lower = message.toLowerCase()
  return lower.includes('link') && (lower.includes('column') || lower.includes('schema cache'))
}

export async function getServices() {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { error: 'Unauthorized' }
    }

    const { data, error } = await auth.supabase
      .from('services')
      .select('*')
      .order('display_order', { ascending: true })

    if (error) {
      console.error('Error fetching services:', error)
      return { error: 'Failed to fetch services' }
    }

    return { data: data || [] }
  } catch (error) {
    console.error('Error in getServices:', error)
    return { error: 'Failed to fetch services' }
  }
}

export async function getService(id: string) {
  try {
    const auth = await requireAdmin()
    if (auth.error || !auth.supabase) {
      return { error: 'Unauthorized' }
    }

    const { data, error } = await auth.supabase
      .from('services')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      console.error('Error fetching service:', error)
      return { error: 'Failed to fetch service' }
    }

    return { data }
  } catch (error) {
    console.error('Error in getService:', error)
    return { error: 'Failed to fetch service' }
  }
}

export async function createService(data: ServiceFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = serviceSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid service data' }
  }

  const validatedData = parsed.data
  const basePayload = {
    title: validatedData.title,
    description: validatedData.description,
    icon_name: validatedData.icon_name,
    status: validatedData.status,
    display_order: validatedData.display_order ?? 0,
  }

  let res = await auth.supabase
    .from('services')
    .insert([{ ...basePayload, ...(validatedData.link ? { link: validatedData.link } : {}) }])
    .select('id')

  if (res.error && isMissingLinkColumnError(res.error.message)) {
    res = await auth.supabase.from('services').insert([basePayload]).select('id')
  }

  if (res.error) {
    console.error('Error creating service:', res.error)
    return { error: formatMutationError('Failed to create service', res.error) }
  }

  if (!res.data || res.data.length === 0) {
    return { error: buildNoRowsAffectedError('Creating service') }
  }

  invalidatePublicTags(CACHE_TAGS.services)
  revalidatePath('/admin/services')
  revalidatePath('/')
  revalidatePath('/solutions')
  return { success: true }
}

export async function updateService(id: string, data: ServiceFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = serviceSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid service data' }
  }

  const validatedData = parsed.data
  const corePayload = {
    title: validatedData.title,
    description: validatedData.description,
    icon_name: validatedData.icon_name,
    status: validatedData.status,
    display_order: validatedData.display_order ?? 0,
  }
  const withTimestamp = {
    ...corePayload,
    updated_at: new Date().toISOString(),
  }

  let res = await auth.supabase
    .from('services')
    .update({ ...withTimestamp, link: validatedData.link || null })
    .eq('id', id)
    .select('id')

  if (res.error && (isMissingLinkColumnError(res.error.message) || isMissingColumnError(res.error.message, 'updated_at'))) {
    const fallbackPayload: Record<string, unknown> = { ...corePayload }
    if (!isMissingLinkColumnError(res.error.message)) {
      fallbackPayload.link = validatedData.link || null
    }
    if (!isMissingColumnError(res.error.message, 'updated_at')) {
      fallbackPayload.updated_at = new Date().toISOString()
    }
    res = await auth.supabase.from('services').update(fallbackPayload).eq('id', id).select('id')
    if (res.error && (isMissingLinkColumnError(res.error.message) || isMissingColumnError(res.error.message, 'updated_at'))) {
      res = await auth.supabase.from('services').update(corePayload).eq('id', id).select('id')
    }
  }

  if (res.error) {
    console.error('Error updating service:', res.error)
    return { error: formatMutationError('Failed to update service', res.error) }
  }

  if (!res.data || res.data.length === 0) {
    return { error: buildNoRowsAffectedError('Updating service') }
  }

  invalidatePublicTags(CACHE_TAGS.services)
  revalidatePath('/admin/services')
  revalidatePath('/')
  revalidatePath('/solutions')
  return { success: true }
}

export async function deleteService(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: deleted, error } = await auth.supabase
    .from('services')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting service:', error)
    return { error: formatMutationError('Failed to delete service', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting service') }
  }

  invalidatePublicTags(CACHE_TAGS.services)
  revalidatePath('/admin/services')
  revalidatePath('/')
  revalidatePath('/solutions')
  return { success: true }
}

export async function updateServiceOrder(items: { id: string; display_order: number }[]) {
  return reorderAdminTableItems({
    table: 'services',
    items,
    revalidatePaths: ['/admin/services', '/', '/solutions'],
    tags: [CACHE_TAGS.services],
  })
}

export async function seedDefaultServices() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: existingRows, error: fetchError } = await auth.supabase
    .from('services')
    .select('id, title, display_order')

  if (fetchError) {
    return { error: 'Failed to read existing services' }
  }

  const existingTitles = new Set(
    (existingRows || [])
      .map((r) => (typeof r.title === 'string' ? r.title.trim().toLowerCase() : ''))
      .filter(Boolean)
  )
  const maxOrder = (existingRows || []).reduce(
    (max, r) => (typeof r.display_order === 'number' && r.display_order > max ? r.display_order : max),
    -1
  )

  const missingDefaults = DEFAULT_SERVICES_SEED.filter(
    (item) => !existingTitles.has(item.title.trim().toLowerCase())
  ).map((item, idx) => ({
    ...item,
    display_order: maxOrder + 1 + idx,
  }))

  if (missingDefaults.length === 0) {
    return { success: true, added: 0 }
  }

  let { error: insertError } = await auth.supabase.from('services').insert(missingDefaults)

  if (insertError && isMissingLinkColumnError(insertError.message)) {
    const withoutLink = missingDefaults.map(({ link: _link, ...rest }) => {
      void _link
      return rest
    })
    const retry = await auth.supabase.from('services').insert(withoutLink)
    insertError = retry.error
  }

  if (insertError) {
    return { error: 'Failed to seed default services' }
  }

  invalidatePublicTags(CACHE_TAGS.services)
  revalidatePath('/admin/services')
  revalidatePath('/')
  revalidatePath('/solutions')
  return { success: true, added: missingDefaults.length }
}

export async function setServiceStatus(id: string, status: 'published' | 'draft' | 'archived') {
  return updateAdminRowStatus({
    table: 'services',
    id,
    status,
    revalidatePaths: ['/admin/services', '/', '/solutions'],
    tags: [CACHE_TAGS.services],
  })
}

export async function duplicateService(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) return { error: 'Unauthorized' }

  const { data: src, error: fetchError } = await auth.supabase
    .from('services')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !src) return { error: 'Service not found' }

  const basePayload = {
    title: `${src.title || 'Service'} (Copy)`,
    description: src.description || '',
    icon_name: src.icon_name || 'Cpu',
    status: 'draft',
    display_order: (typeof src.display_order === 'number' ? src.display_order : 0) + 1,
  }

  let { data: created, error } = await auth.supabase
    .from('services')
    .insert([{ ...basePayload, ...(src.link ? { link: src.link } : {}) }])
    .select('*')
    .single()

  if (error && isMissingLinkColumnError(error.message)) {
    const retry = await auth.supabase.from('services').insert([basePayload]).select('*').single()
    created = retry.data
    error = retry.error
  }

  if (error) return { error: 'Failed to duplicate service' }

  invalidatePublicTags(CACHE_TAGS.services)
  revalidatePath('/admin/services')
  revalidatePath('/')
  revalidatePath('/solutions')
  return { success: true, data: created }
}
