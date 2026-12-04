'use server'

import { cache } from 'react'
import { createPublicClient } from '@/lib/supabase/public'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { useCaseSchema, UseCaseFormValues } from '@/lib/validations/useCase'
import { reorderItemsSchema } from '@/lib/validations/reorder'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { RICH_USE_CASES } from '@/lib/useCasesData'
import { revalidatePath } from 'next/cache'

/**
 * Returns slugs of use cases that exist in the database as `draft` or `archived`
 * so public pages respect admin unpublishing instead of re-injecting built-in presets.
 */
export const getHiddenUseCaseSlugs = cache(async (): Promise<Set<string>> => {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return new Set()
    }
    const supabase = createServerSupabaseAdminClient()
    const { data, error } = await supabase
      .from('use_cases')
      .select('industry_slug')
      .neq('status', 'published')

    if (error || !data) return new Set()
    return new Set(
      data
        .map((row) => (typeof row.industry_slug === 'string' ? row.industry_slug.trim() : ''))
        .filter(Boolean)
    )
  } catch {
    return new Set()
  }
})

export const getPublishedUseCases = cache(async () => {
  try {
    const supabase = createPublicClient()
    const { data, error } = await supabase
      .from('use_cases')
      .select('*')
      .eq('status', 'published')
      .order('display_order', { ascending: true })

    if (error) return { error: 'Failed to fetch use cases' }
    return { data }
  } catch {
    return { error: 'Failed to fetch use cases' }
  }
})

export const getPublishedUseCaseBySlug = cache(async (slug: string) => {
  try {
    const supabase = createPublicClient()
    const { data, error } = await supabase
      .from('use_cases')
      .select('*')
      .eq('industry_slug', slug)
      .eq('status', 'published')
      .maybeSingle()

    if (error) return { error: 'Failed to fetch use case by slug' }
    return { data }
  } catch {
    return { error: 'Failed to fetch use case by slug' }
  }
})

export async function getPublishedUseCaseSlugs(): Promise<
  Array<{ industry_slug: string; updated_at?: string | null; created_at?: string | null }>
> {
  try {
    const supabase = createPublicClient()
    const { data, error } = await supabase
      .from('use_cases')
      .select('industry_slug, updated_at, created_at')
      .eq('status', 'published')
      .order('display_order', { ascending: true })

    if (error || !data) return []
    return data
  } catch {
    return []
  }
}

export async function getUseCases() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('use_cases')
    .select('*')
    .order('display_order', { ascending: true })

  if (error) return { error: error.message || 'Failed to fetch use cases' }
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

  if (error) return { error: error.message || 'Failed to fetch use case' }
  return { data }
}

export async function getUseCaseBySlug(slug: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('use_cases')
    .select('*')
    .eq('industry_slug', slug)
    .single()

  if (error) return { error: 'Failed to fetch use case by slug' }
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

  const { error } = await auth.supabase
    .from('use_cases')
    .insert([{ ...validatedData }])

  if (error) return { error: error.message }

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

  const { error } = await auth.supabase
    .from('use_cases')
    .update({ ...validatedData })
    .eq('id', id)

  if (error) return { error: error.message }

  if (current?.cover_image_url && current.cover_image_url !== validatedData.cover_image_url) {
    await deleteStorageFileByUrl(auth.supabase, current.cover_image_url)
  }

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

  const { error } = await auth.supabase
    .from('use_cases')
    .delete()
    .eq('id', id)

  if (error) return { error: error.message }

  if (current?.cover_image_url) {
    await deleteStorageFileByUrl(auth.supabase, current.cover_image_url)
  }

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
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = reorderItemsSchema.safeParse(items)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid reorder payload' }
  }

  const results = await Promise.all(
    parsed.data.map((item) =>
      auth.supabase!
        .from('use_cases')
        .update({ display_order: item.display_order })
        .eq('id', item.id)
    )
  )

  const failed = results.find((r) => r.error)
  if (failed?.error) {
    return { error: failed.error.message || 'Failed to update order' }
  }

  revalidatePath('/admin/use-cases')
  revalidatePath('/use-cases')
  revalidatePath('/')
  return { success: true }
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
    return { error: error.message }
  }

  revalidatePath('/admin/use-cases')
  revalidatePath('/use-cases')
  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return { success: true }
}
