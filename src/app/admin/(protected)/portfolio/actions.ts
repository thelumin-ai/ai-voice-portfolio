'use server'

import { revalidatePath } from 'next/cache'
import { portfolioSchema, PortfolioFormValues } from '@/lib/validations/portfolio'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { sanitizeRichHtml } from '@/lib/sanitizeHtml'
import { encryptSecret } from '@/lib/server/crypto'
import { buildPortfolioSlug } from '@/lib/slug'
import { reorderAdminTableItems } from '@/lib/server/reorder'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  updateAdminRowStatus,
} from '@/lib/server/adminMutations'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { recordAdminAuditLog } from '@/lib/server/logger'
import type { PortfolioMediaFile, PortfolioProject } from '@/lib/types'

/**
 * Redacts write-only secret `api_key` from admin browser payloads while preserving
 * `has_api_key` so the admin UI knows a key is already configured.
 */
export type AdminPortfolioProject = PortfolioProject & { id: string }

function redactAdminPortfolioRow<T extends Record<string, unknown>>(row: T): AdminPortfolioProject {
  const rawKey = typeof row.api_key === 'string' ? row.api_key.trim() : ''
  const isPublicVapiKey = row.voice_platform === 'vapi'
  return {
    ...row,
    id: String(row.id || ''),
    slug: buildPortfolioSlug({
      slug: typeof row.slug === 'string' ? row.slug : null,
      title: typeof row.title === 'string' ? row.title : null,
      id: typeof row.id === 'string' ? row.id : null,
    }),
    // Only Vapi public keys are safe to display; Retell & ElevenLabs keys remain write-only
    api_key: isPublicVapiKey ? rawKey : '',
    has_api_key: Boolean(rawKey),
  } as unknown as AdminPortfolioProject
}

function collectMediaUrls(row: {
  cover_image_url?: string | null
  media_url?: string | null
  media_files?: unknown
}): Set<string> {
  const urls = new Set<string>()
  if (typeof row.cover_image_url === 'string' && row.cover_image_url.trim()) {
    urls.add(row.cover_image_url.trim())
  }
  if (typeof row.media_url === 'string' && row.media_url.trim().startsWith('http')) {
    urls.add(row.media_url.trim())
  }
  if (Array.isArray(row.media_files)) {
    for (const item of row.media_files as PortfolioMediaFile[]) {
      if (item && typeof item.url === 'string' && item.url.trim()) {
        urls.add(item.url.trim())
      }
    }
  }
  return urls
}

export async function getAdminPortfolioProjects(): Promise<{
  data: AdminPortfolioProject[]
  error?: string
}> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { data: [], error: 'Unauthorized' }
  }

  // Lightweight list query: omits `case_study_body` rich HTML and write-only `api_key`.
  // Full case study HTML is loaded lazily when previewing or editing a single project.
  const firstRes = await auth.supabase
    .from('portfolio_projects')
    .select(
      'id, slug, title, industry_tag, short_description, metrics, integrations, media_files, project_type, media_url, cover_image_url, voice_platform, status, is_featured, display_order, created_at'
    )
    .order('display_order', { ascending: true })

  let rows: Array<Record<string, unknown>> | null = firstRes.data as Array<Record<string, unknown>> | null
  let fetchError = firstRes.error

  if (fetchError && /column .*slug.* does not exist/i.test(fetchError.message || '')) {
    const fallbackRes = await auth.supabase
      .from('portfolio_projects')
      .select(
        'id, title, industry_tag, short_description, metrics, integrations, media_files, project_type, media_url, cover_image_url, voice_platform, status, is_featured, display_order, created_at'
      )
      .order('display_order', { ascending: true })
    rows = fallbackRes.data as Array<Record<string, unknown>> | null
    fetchError = fallbackRes.error
  }

  if (fetchError) {
    console.error('Error fetching portfolio projects:', fetchError)
    return { data: [], error: 'Failed to fetch portfolio projects' }
  }

  return {
    data: (rows || []).map(redactAdminPortfolioRow),
  }
}

export async function getPortfolioProjects(): Promise<PortfolioProject[]> {
  const { data } = await getAdminPortfolioProjects()
  return data
}

export async function getPortfolioProject(id: string): Promise<PortfolioProject | null> {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return null
  }

  const { data, error } = await auth.supabase
    .from('portfolio_projects')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) {
    console.error('Error fetching portfolio project:', error)
    return null
  }

  return redactAdminPortfolioRow(data as Record<string, unknown>)
}

export async function createPortfolioProject(values: PortfolioFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = portfolioSchema.safeParse(values)
  if (!parsed.success) {
    return { error: parsed.error.issues?.[0]?.message || 'Invalid form data' }
  }

  const { id: _id, clear_api_key: _clear, slug: rawSlug, ...rest } = parsed.data
  void _id
  void _clear

  const platform = rest.voice_platform || 'vapi'
  const rawApiKey = (rest.api_key || '').trim()
  const storedApiKey = rawApiKey
    ? platform === 'vapi'
      ? rawApiKey
      : encryptSecret(rawApiKey)
    : ''

  const slug = buildPortfolioSlug({ slug: rawSlug, title: rest.title })
  const basePayload = {
    ...rest,
    voice_platform: platform,
    api_key: storedApiKey,
    ...(typeof rest.case_study_body === 'string'
      ? { case_study_body: sanitizeRichHtml(rest.case_study_body) }
      : {}),
  }

  let insertRes = await auth.supabase
    .from('portfolio_projects')
    .insert([{ ...basePayload, slug }])
    .select()
    .single()

  // Graceful fallback if `slug` column hasn't been migrated yet
  if (insertRes.error && /column .*slug.* does not exist/i.test(insertRes.error.message || '')) {
    insertRes = await auth.supabase
      .from('portfolio_projects')
      .insert([basePayload])
      .select()
      .single()
  }

  if (insertRes.error) {
    console.error('Error creating portfolio project:', insertRes.error)
    return { error: formatMutationError('Failed to create portfolio project', insertRes.error) }
  }

  if (!insertRes.data) {
    return { error: buildNoRowsAffectedError('Creating portfolio project') }
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'portfolio.create',
    resourceType: 'portfolio_projects',
    resourceId: insertRes.data?.id,
    metadata: { title: rest.title },
  })

  invalidatePublicTags(CACHE_TAGS.portfolio)
  revalidatePath('/admin/portfolio')
  revalidatePath('/portfolio')
  revalidatePath(`/portfolio/${slug}`)
  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return { data: redactAdminPortfolioRow(insertRes.data as Record<string, unknown>) }
}

export async function updatePortfolioProject(id: string, values: PortfolioFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = portfolioSchema.safeParse(values)
  if (!parsed.success) {
    return { error: parsed.error.issues?.[0]?.message || 'Invalid form data' }
  }

  const { data: existing } = await auth.supabase
    .from('portfolio_projects')
    .select('cover_image_url, media_url, media_files, api_key, voice_platform')
    .eq('id', id)
    .maybeSingle()

  const { id: _id, clear_api_key: clearApiKey, slug: rawSlug, ...rest } = parsed.data
  void _id

  const platform = rest.voice_platform || 'vapi'
  const nextApiKeyInput = (rest.api_key || '').trim()

  // Preserve write-only Retell/ElevenLabs api_key unless replaced or explicitly cleared
  let resolvedApiKey: string
  if (clearApiKey) {
    resolvedApiKey = ''
  } else if (nextApiKeyInput) {
    resolvedApiKey = platform === 'vapi' ? nextApiKeyInput : encryptSecret(nextApiKeyInput)
  } else if (platform !== 'vapi') {
    resolvedApiKey = typeof existing?.api_key === 'string' ? existing.api_key : ''
  } else {
    resolvedApiKey = ''
  }

  const slug = buildPortfolioSlug({ slug: rawSlug, title: rest.title, id })
  const basePayload = {
    ...rest,
    voice_platform: platform,
    api_key: resolvedApiKey,
    ...(typeof rest.case_study_body === 'string'
      ? { case_study_body: sanitizeRichHtml(rest.case_study_body) }
      : {}),
  }

  let updateRes = await auth.supabase
    .from('portfolio_projects')
    .update({ ...basePayload, slug })
    .eq('id', id)
    .select()
    .single()

  if (updateRes.error && /column .*slug.* does not exist/i.test(updateRes.error.message || '')) {
    updateRes = await auth.supabase
      .from('portfolio_projects')
      .update(basePayload)
      .eq('id', id)
      .select()
      .single()
  }

  if (updateRes.error) {
    console.error('Error updating portfolio project:', updateRes.error)
    if (updateRes.error.code === 'PGRST116') {
      return { error: buildNoRowsAffectedError('Updating portfolio project') }
    }
    return { error: formatMutationError('Failed to update portfolio project', updateRes.error) }
  }

  if (!updateRes.data) {
    return { error: buildNoRowsAffectedError('Updating portfolio project') }
  }

  // Delete ALL replaced/removed storage assets (cover_image_url, media_url, media_files[])
  if (existing) {
    const oldUrls = collectMediaUrls(existing)
    const newUrls = collectMediaUrls({
      cover_image_url: rest.cover_image_url,
      media_url: rest.media_url,
      media_files: rest.media_files,
    })
    for (const oldUrl of oldUrls) {
      if (!newUrls.has(oldUrl)) {
        await deleteStorageFileByUrl(auth.supabase, oldUrl)
      }
    }
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'portfolio.update',
    resourceType: 'portfolio_projects',
    resourceId: id,
    metadata: { title: rest.title },
  })

  invalidatePublicTags(CACHE_TAGS.portfolio)
  revalidatePath('/admin/portfolio')
  revalidatePath('/portfolio')
  revalidatePath(`/portfolio/${slug}`)
  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return { data: redactAdminPortfolioRow(updateRes.data as Record<string, unknown>) }
}

export async function deletePortfolioProject(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: existing } = await auth.supabase
    .from('portfolio_projects')
    .select('cover_image_url, media_url, media_files, title')
    .eq('id', id)
    .maybeSingle()

  const { data: deleted, error } = await auth.supabase
    .from('portfolio_projects')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting portfolio project:', error)
    return { error: formatMutationError('Failed to delete portfolio project', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting portfolio project') }
  }

  if (existing) {
    for (const url of collectMediaUrls(existing)) {
      await deleteStorageFileByUrl(auth.supabase, url)
    }
  }

  await recordAdminAuditLog({
    actorId: auth.user?.id,
    actorEmail: auth.user?.email,
    action: 'portfolio.delete',
    resourceType: 'portfolio_projects',
    resourceId: id,
    metadata: { title: existing?.title },
  })

  invalidatePublicTags(CACHE_TAGS.portfolio)
  revalidatePath('/admin/portfolio')
  revalidatePath('/portfolio')
  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return { success: true }
}

export async function reorderPortfolioProjects(items: { id: string; display_order: number }[]) {
  return reorderAdminTableItems({
    table: 'portfolio_projects',
    items,
    revalidatePaths: ['/admin/portfolio', '/portfolio', '/'],
    tags: [CACHE_TAGS.portfolio],
  })
}

export async function setPortfolioProjectStatus(
  id: string,
  status: 'published' | 'draft' | 'archived'
) {
  return updateAdminRowStatus({
    table: 'portfolio_projects',
    id,
    status,
    revalidatePaths: ['/admin/portfolio', '/portfolio', '/', '/sitemap.xml'],
    tags: [CACHE_TAGS.portfolio],
  })
}

export async function duplicatePortfolioProject(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) return { error: 'Unauthorized' }

  const { data: src, error: fetchError } = await auth.supabase
    .from('portfolio_projects')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !src) return { error: 'Project not found' }

  const suffix = Date.now().toString(36).slice(-4)
  const copyTitle = `${src.title || 'Project'} (Copy)`
  const copySlug = buildPortfolioSlug({ title: `${copyTitle}-${suffix}` })
  const basePayload = {
    title: copyTitle,
    industry_tag: src.industry_tag || '',
    short_description: src.short_description || '',
    case_study_body: src.case_study_body || '',
    metrics: src.metrics || [],
    integrations: src.integrations || [],
    media_files: src.media_files || [],
    project_type: src.project_type || 'webrtc',
    media_url: src.media_url || '',
    cover_image_url: src.cover_image_url || '',
    voice_platform: src.voice_platform || 'vapi',
    api_key: src.api_key || '',
    status: 'draft',
    is_featured: false,
    display_order: (typeof src.display_order === 'number' ? src.display_order : 0) + 1,
  }

  let insertRes = await auth.supabase
    .from('portfolio_projects')
    .insert([{ ...basePayload, slug: copySlug }])
    .select('*')
    .single()

  if (insertRes.error && /column .*slug.* does not exist/i.test(insertRes.error.message || '')) {
    insertRes = await auth.supabase
      .from('portfolio_projects')
      .insert([basePayload])
      .select('*')
      .single()
  }

  if (insertRes.error || !insertRes.data) {
    return { error: 'Failed to duplicate portfolio project' }
  }

  invalidatePublicTags(CACHE_TAGS.portfolio)
  revalidatePath('/admin/portfolio')
  revalidatePath('/portfolio')
  revalidatePath('/')
  return { success: true, data: redactAdminPortfolioRow(insertRes.data as Record<string, unknown>) }
}
