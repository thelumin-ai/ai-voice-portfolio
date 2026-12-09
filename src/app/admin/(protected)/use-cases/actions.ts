'use server'

import { useCaseSchema, UseCaseFormValues } from '@/lib/validations/useCase'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { RICH_USE_CASES } from '@/lib/useCasesData'
import { reorderAdminTableItems } from '@/lib/server/reorder'
import { updateAdminRowStatus } from '@/lib/server/adminMutations'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { revalidatePath } from 'next/cache'

export async function getUseCases() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('use_cases')
    .select('*')
    .order('display_order', { ascending: true })

  if (error) return { error: 'Failed to fetch use cases' }
  return { data }
}

export async function getUseCase(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('use_cases')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return { error: 'Failed to fetch use case' }
  return { data }
}

export async function createUseCase(data: UseCaseFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = useCaseSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid use case data' }
  }

  const validatedData = parsed.data
  let { error } = await auth.supabase.from('use_cases').insert([{ ...validatedData }])

  if (error && /column .*voice_agent_url.* does not exist/i.test(error.message || '')) {
    const { voice_agent_url: _v, ...withoutVoice } = validatedData
    void _v
    const retry = await auth.supabase.from('use_cases').insert([withoutVoice])
    error = retry.error
  }

  if (error) {
    console.error('Error creating use case:', error)
    return { error: 'Failed to create use case' }
  }

  invalidatePublicTags(CACHE_TAGS.useCases)
  revalidatePath('/admin/use-cases')
  revalidatePath('/use-cases')
  revalidatePath('/')
  revalidatePath(`/use-cases/${validatedData.industry_slug}`)
  revalidatePath('/sitemap.xml')
  return { success: true }
}

export async function updateUseCase(id: string, data: UseCaseFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = useCaseSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid use case data' }
  }

  const validatedData = parsed.data

  const { data: current } = await auth.supabase
    .from('use_cases')
    .select('industry_slug, cover_image_url')
    .eq('id', id)
    .maybeSingle()

  let { error } = await auth.supabase
    .from('use_cases')
    .update({ ...validatedData })
    .eq('id', id)

  if (error && /column .*voice_agent_url.* does not exist/i.test(error.message || '')) {
    const { voice_agent_url: _v, ...withoutVoice } = validatedData
    void _v
    const retry = await auth.supabase.from('use_cases').update(withoutVoice).eq('id', id)
    error = retry.error
  }

  if (error) {
    console.error('Error updating use case:', error)
    return { error: 'Failed to update use case' }
  }

  if (current?.cover_image_url && current.cover_image_url !== validatedData.cover_image_url) {
    await deleteStorageFileByUrl(auth.supabase, current.cover_image_url)
  }

  invalidatePublicTags(CACHE_TAGS.useCases)
  revalidatePath('/admin/use-cases')
  revalidatePath('/use-cases')
  revalidatePath('/')
  revalidatePath(`/use-cases/${validatedData.industry_slug}`)
  if (current?.industry_slug && current.industry_slug !== validatedData.industry_slug) {
    revalidatePath(`/use-cases/${current.industry_slug}`)
  }
  revalidatePath('/sitemap.xml')
  return { success: true }
}

export async function deleteUseCase(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: current } = await auth.supabase
    .from('use_cases')
    .select('industry_slug, cover_image_url')
    .eq('id', id)
    .maybeSingle()

  const { error } = await auth.supabase.from('use_cases').delete().eq('id', id)
  if (error) {
    console.error('Error deleting use case:', error)
    return { error: 'Failed to delete use case' }
  }

  if (current?.cover_image_url) {
    await deleteStorageFileByUrl(auth.supabase, current.cover_image_url)
  }

  invalidatePublicTags(CACHE_TAGS.useCases)
  revalidatePath('/admin/use-cases')
  revalidatePath('/use-cases')
  revalidatePath('/')
  if (current?.industry_slug) {
    revalidatePath(`/use-cases/${current.industry_slug}`)
  }
  revalidatePath('/sitemap.xml')
  return { success: true }
}

export async function updateUseCaseOrder(items: { id: string; display_order: number }[]) {
  return reorderAdminTableItems({
    table: 'use_cases',
    items,
    revalidatePaths: ['/admin/use-cases', '/use-cases', '/'],
    tags: [CACHE_TAGS.useCases],
  })
}

export async function seedDefaultUseCases() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const rows = RICH_USE_CASES.map((item, idx) => ({
    industry_slug: item.industry_slug,
    name: item.name,
    headline: item.headline,
    subhead: item.subhead,
    problem: item.problem,
    features: item.features,
    flow: item.flow,
    results: item.results,
    cover_image_url: item.cover_image_url,
    icon_name: item.icon_name,
    status: 'published',
    display_order: idx,
  }))

  const { error } = await auth.supabase
    .from('use_cases')
    .upsert(rows, { onConflict: 'industry_slug', ignoreDuplicates: true })

  if (error) {
    console.error('Error seeding use cases:', error)
    return { error: 'Failed to seed default use cases' }
  }

  invalidatePublicTags(CACHE_TAGS.useCases)
  revalidatePath('/admin/use-cases')
  revalidatePath('/use-cases')
  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return { success: true }
}

export async function setUseCaseStatus(id: string, status: 'published' | 'draft' | 'archived') {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) return { error: 'Unauthorized' }

  const { data: current } = await auth.supabase
    .from('use_cases')
    .select('industry_slug')
    .eq('id', id)
    .maybeSingle()

  return updateAdminRowStatus({
    table: 'use_cases',
    id,
    status,
    revalidatePaths: [
      '/admin/use-cases',
      '/use-cases',
      '/',
      ...(current?.industry_slug ? [`/use-cases/${current.industry_slug}`] : []),
      '/sitemap.xml',
    ],
    tags: [CACHE_TAGS.useCases],
  })
}

export async function duplicateUseCase(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) return { error: 'Unauthorized' }

  const { data: source, error: fetchError } = await auth.supabase
    .from('use_cases')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !source) {
    return { error: 'Could not find use case to duplicate' }
  }

  const baseSlug = (source.industry_slug || 'industry').replace(/-copy(-\d+)?$/, '')
  const uniqueSuffix = Date.now().toString(36).slice(-4)
  const copySlug = `${baseSlug}-copy-${uniqueSuffix}`

  const insertPayload = {
    industry_slug: copySlug,
    name: `${source.name || 'Use Case'} (Copy)`,
    headline: source.headline || '',
    subhead: source.subhead || '',
    problem: source.problem || '',
    features: Array.isArray(source.features) ? source.features : [],
    flow: Array.isArray(source.flow) ? source.flow : [],
    results: Array.isArray(source.results) ? source.results : [],
    cover_image_url: source.cover_image_url || '',
    icon_name: source.icon_name || 'Briefcase',
    voice_agent_url: source.voice_agent_url || '',
    status: 'draft',
    display_order: typeof source.display_order === 'number' ? source.display_order + 1 : 0,
  }

  let { data: inserted, error } = await auth.supabase
    .from('use_cases')
    .insert([insertPayload])
    .select()
    .single()

  if (error && /column .*voice_agent_url.* does not exist/i.test(error.message || '')) {
    const { voice_agent_url: _v, ...withoutVoice } = insertPayload
    void _v
    const retry = await auth.supabase.from('use_cases').insert([withoutVoice]).select().single()
    inserted = retry.data
    error = retry.error
  }

  if (error) {
    console.error('Error duplicating use case:', error)
    return { error: 'Failed to duplicate use case' }
  }

  invalidatePublicTags(CACHE_TAGS.useCases)
  revalidatePath('/admin/use-cases')
  return { success: true, data: inserted }
}
