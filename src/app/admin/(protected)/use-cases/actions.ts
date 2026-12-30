'use server'

import { useCaseSchema, UseCaseFormValues } from '@/lib/validations/useCase'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { RICH_USE_CASES, resolveRichUseCase } from '@/lib/useCasesData'
import { reorderAdminTableItems } from '@/lib/server/reorder'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  isMissingColumnError,
  updateAdminRowStatus,
} from '@/lib/server/adminMutations'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import type { UseCaseExtendedContent, UseCaseRecord } from '@/lib/types'
import { revalidatePath } from 'next/cache'

const RICH_OVERRIDES_KEY = 'use_case_rich_overrides'
type SupabaseLike = NonNullable<Awaited<ReturnType<typeof requireAdmin>>['supabase']>

function extractExtendedContent(validated: UseCaseFormValues): UseCaseExtendedContent | null {
  const ext: UseCaseExtendedContent = {}
  if (validated.category_tag?.trim()) ext.categoryTag = validated.category_tag.trim()
  if (validated.accent) ext.accent = validated.accent
  const ddTitle = validated.deep_dive_title?.trim() || ''
  const ddParas = (validated.deep_dive_paragraphs || []).map((p) => p.trim()).filter(Boolean)
  if (ddTitle || ddParas.length > 0) {
    ext.deepDive = { title: ddTitle, paragraphs: ddParas }
  }
  const scenarios = (validated.scenarios || []).filter(
    (s) => s.title || s.trigger || s.action || s.outcome
  )
  if (scenarios.length > 0) ext.scenarios = scenarios

  const agentName = validated.sample_dialogue_agent?.trim() || ''
  const context = validated.sample_dialogue_context?.trim() || ''
  const turns = (validated.sample_dialogue_turns || []).filter((t) => t.text.trim().length > 0)
  if (agentName || context || turns.length > 0) {
    ext.sampleDialogue = { agentName, context, turns }
  }

  const integrations = (validated.integrations || []).map((i) => i.trim()).filter(Boolean)
  if (integrations.length > 0) ext.integrations = integrations

  return Object.keys(ext).length > 0 ? ext : null
}

function splitDbCorePayload(validated: UseCaseFormValues) {
  return {
    industry_slug: validated.industry_slug,
    name: validated.name,
    headline: validated.headline,
    subhead: validated.subhead,
    problem: validated.problem,
    features: validated.features || [],
    flow: validated.flow || [],
    results: validated.results || [],
    cover_image_url: validated.cover_image_url || '',
    icon_name: validated.icon_name || 'Briefcase',
    voice_agent_url: validated.voice_agent_url || '',
    status: validated.status,
    display_order: validated.display_order ?? 0,
  }
}

async function readRichOverridesMap(
  supabase: SupabaseLike
): Promise<Record<string, UseCaseExtendedContent>> {
  try {
    const { data } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', RICH_OVERRIDES_KEY)
      .maybeSingle()
    if (data?.setting_value && typeof data.setting_value === 'object') {
      return data.setting_value as Record<string, UseCaseExtendedContent>
    }
  } catch {
    // non-fatal
  }
  return {}
}

async function persistRichOverride(
  supabase: SupabaseLike,
  slug: string,
  ext: UseCaseExtendedContent | null,
  previousSlug?: string | null
) {
  try {
    const current = await readRichOverridesMap(supabase)
    const next = { ...current }
    if (previousSlug && previousSlug !== slug) {
      delete next[previousSlug]
    }
    if (ext) {
      next[slug] = ext
    } else {
      delete next[slug]
    }
    await supabase.from('site_settings').upsert(
      {
        setting_key: RICH_OVERRIDES_KEY,
        setting_value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'setting_key' }
    )
  } catch (err) {
    console.error('Error persisting use-case rich override:', err)
  }
}

export async function getUseCases() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  // Lightweight list query — omits large `extended_content` JSONB blob until editing a single row
  const firstRes = await auth.supabase
    .from('use_cases')
    .select(
      'id, industry_slug, name, headline, subhead, problem, features, flow, results, cover_image_url, icon_name, voice_agent_url, status, display_order'
    )
    .order('display_order', { ascending: true })

  let rows: Array<Record<string, unknown>> | null = firstRes.data as Array<Record<string, unknown>> | null
  let fetchError = firstRes.error

  if (fetchError && isMissingColumnError(fetchError.message, 'voice_agent_url')) {
    const fallbackRes = await auth.supabase
      .from('use_cases')
      .select(
        'id, industry_slug, name, headline, subhead, problem, features, flow, results, cover_image_url, icon_name, status, display_order'
      )
      .order('display_order', { ascending: true })
    rows = fallbackRes.data as Array<Record<string, unknown>> | null
    fetchError = fallbackRes.error
  }

  if (fetchError) return { error: 'Failed to fetch use cases' }
  return { data: (rows || []) as unknown as Array<UseCaseRecord & { id: string }> }
}

export async function getUseCase(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const [{ data, error }, overrides] = await Promise.all([
    auth.supabase.from('use_cases').select('*').eq('id', id).single(),
    readRichOverridesMap(auth.supabase),
  ])

  if (error || !data) return { error: 'Failed to fetch use case' }

  const row = data as UseCaseRecord
  const override = row.industry_slug ? overrides[row.industry_slug] : undefined
  const mergedRow: UseCaseRecord = override
    ? { ...row, extended_content: { ...(row.extended_content || {}), ...override } }
    : row
  const resolved = resolveRichUseCase(mergedRow.industry_slug, mergedRow)

  return {
    data: {
      id: mergedRow.id,
      industry_slug: mergedRow.industry_slug || '',
      name: mergedRow.name || '',
      headline: mergedRow.headline || '',
      subhead: mergedRow.subhead || '',
      problem: mergedRow.problem || '',
      features: Array.isArray(mergedRow.features) ? mergedRow.features : [],
      flow: Array.isArray(mergedRow.flow) ? mergedRow.flow : [],
      results: Array.isArray(mergedRow.results) ? mergedRow.results : [],
      cover_image_url: mergedRow.cover_image_url ?? '',
      icon_name: mergedRow.icon_name ?? 'Briefcase',
      voice_agent_url: mergedRow.voice_agent_url ?? '',
      status: mergedRow.status ?? 'published',
      display_order: typeof mergedRow.display_order === 'number' ? mergedRow.display_order : 0,
      category_tag: resolved?.categoryTag || '',
      accent: resolved?.accent || 'blue',
      deep_dive_title: resolved?.deepDive?.title || '',
      deep_dive_paragraphs: resolved?.deepDive?.paragraphs || [],
      scenarios: resolved?.scenarios || [],
      sample_dialogue_agent: resolved?.sampleDialogue?.agentName || '',
      sample_dialogue_context: resolved?.sampleDialogue?.context || '',
      sample_dialogue_turns: resolved?.sampleDialogue?.turns || [],
      integrations: resolved?.integrations || [],
    },
  }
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
  const corePayload = splitDbCorePayload(validatedData)
  const extendedContent = extractExtendedContent(validatedData)

  let res = await auth.supabase
    .from('use_cases')
    .insert([
      extendedContent ? { ...corePayload, extended_content: extendedContent } : corePayload,
    ])
    .select('id')

  if (
    res.error &&
    (isMissingColumnError(res.error.message, 'extended_content') ||
      isMissingColumnError(res.error.message, 'voice_agent_url'))
  ) {
    const retryPayload: Record<string, unknown> = { ...corePayload }
    if (isMissingColumnError(res.error.message, 'voice_agent_url')) {
      delete retryPayload.voice_agent_url
    }
    res = await auth.supabase.from('use_cases').insert([retryPayload]).select('id')
    if (res.error && isMissingColumnError(res.error.message, 'voice_agent_url')) {
      delete retryPayload.voice_agent_url
      res = await auth.supabase.from('use_cases').insert([retryPayload]).select('id')
    }
  }

  if (res.error) {
    console.error('Error creating use case:', res.error)
    return {
      error:
        res.error.code === '23505'
          ? 'A use case with this industry slug already exists.'
          : formatMutationError('Failed to create use case', res.error),
    }
  }

  if (!res.data || res.data.length === 0) {
    return { error: buildNoRowsAffectedError('Creating use case') }
  }

  await persistRichOverride(auth.supabase, validatedData.industry_slug, extendedContent)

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
  const corePayload = splitDbCorePayload(validatedData)
  const extendedContent = extractExtendedContent(validatedData)

  const { data: current } = await auth.supabase
    .from('use_cases')
    .select('industry_slug, cover_image_url')
    .eq('id', id)
    .maybeSingle()

  let res = await auth.supabase
    .from('use_cases')
    .update(extendedContent ? { ...corePayload, extended_content: extendedContent } : corePayload)
    .eq('id', id)
    .select('id')

  if (
    res.error &&
    (isMissingColumnError(res.error.message, 'extended_content') ||
      isMissingColumnError(res.error.message, 'voice_agent_url'))
  ) {
    const retryPayload: Record<string, unknown> = { ...corePayload }
    if (isMissingColumnError(res.error.message, 'voice_agent_url')) {
      delete retryPayload.voice_agent_url
    }
    res = await auth.supabase.from('use_cases').update(retryPayload).eq('id', id).select('id')
    if (res.error && isMissingColumnError(res.error.message, 'voice_agent_url')) {
      delete retryPayload.voice_agent_url
      res = await auth.supabase.from('use_cases').update(retryPayload).eq('id', id).select('id')
    }
  }

  if (res.error) {
    console.error('Error updating use case:', res.error)
    return {
      error:
        res.error.code === '23505'
          ? 'Another use case already uses that industry slug.'
          : formatMutationError('Failed to update use case', res.error),
    }
  }

  if (!res.data || res.data.length === 0) {
    return { error: buildNoRowsAffectedError('Updating use case') }
  }

  await persistRichOverride(
    auth.supabase,
    validatedData.industry_slug,
    extendedContent,
    current?.industry_slug
  )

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

  const { data: deleted, error } = await auth.supabase
    .from('use_cases')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting use case:', error)
    return { error: formatMutationError('Failed to delete use case', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting use case') }
  }

  if (current?.industry_slug) {
    await persistRichOverride(auth.supabase, current.industry_slug, null)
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
    return { error: formatMutationError('Failed to seed default use cases', error) }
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

  const [{ data: source, error: fetchError }, overrides] = await Promise.all([
    auth.supabase.from('use_cases').select('*').eq('id', id).single(),
    readRichOverridesMap(auth.supabase),
  ])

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

  if (error && isMissingColumnError(error.message, 'voice_agent_url')) {
    const { voice_agent_url: _v, ...withoutVoice } = insertPayload
    void _v
    const retry = await auth.supabase.from('use_cases').insert([withoutVoice]).select().single()
    inserted = retry.data
    error = retry.error
  }

  if (error) {
    console.error('Error duplicating use case:', error)
    return { error: formatMutationError('Failed to duplicate use case', error) }
  }

  const sourceExt =
    (source.extended_content as UseCaseExtendedContent | null | undefined) ||
    (source.industry_slug ? overrides[source.industry_slug] : undefined) ||
    null
  if (sourceExt) {
    await persistRichOverride(auth.supabase, copySlug, sourceExt)
  }

  invalidatePublicTags(CACHE_TAGS.useCases)
  revalidatePath('/admin/use-cases')
  return { success: true, data: inserted }
}
