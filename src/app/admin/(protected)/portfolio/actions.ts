'use server'

import { createPublicClient } from '@/lib/supabase/public'
import { createServerSupabaseAdminClient } from '@/lib/server/secrets'
import { revalidatePath } from 'next/cache'
import { portfolioSchema, PortfolioFormValues } from '@/lib/validations/portfolio'
import { reorderItemsSchema } from '@/lib/validations/reorder'
import { requireAdmin } from '@/lib/auth/admin'
import { deleteStorageFileByUrl } from '@/lib/storage'
import { parseVoiceAgentInput, type VoicePlatformHint } from '@/lib/voiceAgentUrl'
import { sanitizeRichHtml } from '@/lib/sanitizeHtml'

function sanitizePublicPortfolioProject<
  T extends {
    project_type?: string | null
    media_url?: string | null
    api_key?: string | null
    voice_platform?: string | null
    case_study_body?: string | null
  },
>(project: T): T {
  const isVoiceEmbed = project.project_type === 'webrtc' || project.project_type === 'iframe'
  let sanitizedMediaUrl = project.media_url
  let sanitizedPlatform = project.voice_platform
  let sanitizedApiKey = project.voice_platform === 'vapi' ? project.api_key : null

  if (isVoiceEmbed && project.media_url) {
    const hint: VoicePlatformHint =
      project.voice_platform === 'elevenlabs' ||
      project.voice_platform === 'retell' ||
      project.voice_platform === 'vapi'
        ? project.voice_platform
        : 'auto'
    const parsed = parseVoiceAgentInput(project.media_url, hint)
    if (parsed.platform === 'vapi' && parsed.agentId) {
      sanitizedMediaUrl = parsed.agentId
      sanitizedPlatform = 'vapi'
      sanitizedApiKey = (project.api_key || parsed.publicKey || null)
    } else if (parsed.platform === 'elevenlabs' && parsed.agentId) {
      sanitizedMediaUrl = parsed.agentId
      sanitizedPlatform = 'elevenlabs'
      sanitizedApiKey = null
    } else if (parsed.platform === 'retell' && !parsed.isShareUrl && parsed.agentId) {
      sanitizedMediaUrl = parsed.agentId
      sanitizedPlatform = 'retell'
      sanitizedApiKey = null
    }
  }

  return {
    ...project,
    media_url: sanitizedMediaUrl,
    voice_platform: sanitizedPlatform,
    api_key: sanitizedApiKey,
    ...(typeof project.case_study_body === 'string'
      ? { case_study_body: sanitizeRichHtml(project.case_study_body) }
      : {}),
  }
}

/**
 * Public-safe portfolio loader: returns ONLY published projects, redacts secret keys,
 * sanitizes rich HTML, and strips raw Vapi/ElevenLabs/Retell dashboard share URLs.
 * Uses the server admin client when available (so Vapi public keys work even after
 * column-level `REVOKE SELECT (api_key) FROM anon`) and falls back gracefully without
 * `api_key` when only the anon client is available.
 */
export async function getPublicPortfolioProjects(options?: {
  includeBody?: boolean
  limit?: number
}) {
  const includeBody = options?.includeBody ?? true
  const baseColumns = [
    'id',
    'title',
    'industry_tag',
    'short_description',
    ...(includeBody ? ['case_study_body'] : []),
    'metrics',
    'integrations',
    'media_files',
    'project_type',
    'media_url',
    'cover_image_url',
    'voice_platform',
    'status',
    'is_featured',
    'display_order',
    'created_at',
  ]

  try {
    const supabase = createServerSupabaseAdminClient()
    let query = supabase
      .from('portfolio_projects')
      .select([...baseColumns, 'api_key'].join(', '))
      .eq('status', 'published')
      .order('display_order', { ascending: true })

    if (options?.limit && options.limit > 0) {
      query = query.limit(options.limit)
    }

    const { data, error } = await query

    if (!error) {
      return ((data || []) as unknown as Array<Record<string, unknown>>).map((project) =>
        sanitizePublicPortfolioProject(project)
      )
    }

    // Fallback if anon client is active and `api_key` SELECT has been revoked for anon
    const fallbackClient = createPublicClient()
    let fallbackQuery = fallbackClient
      .from('portfolio_projects')
      .select(baseColumns.join(', '))
      .eq('status', 'published')
      .order('display_order', { ascending: true })

    if (options?.limit && options.limit > 0) {
      fallbackQuery = fallbackQuery.limit(options.limit)
    }

    const { data: fallbackData, error: fallbackError } = await fallbackQuery
    if (fallbackError) {
      console.error('Error fetching public portfolio projects:', fallbackError)
      return []
    }

    return ((fallbackData || []) as unknown as Array<Record<string, unknown>>).map((project) =>
      sanitizePublicPortfolioProject({ ...project, api_key: null })
    )
  } catch (error) {
    console.error('Error fetching public portfolio projects:', error)
    return []
  }
}

/**
 * Admin-only portfolio loader (includes error info alongside rows).
 */
export async function getAdminPortfolioProjects() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { data: [], error: 'Unauthorized' }
  }

  const { data, error } = await auth.supabase
    .from('portfolio_projects')
    .select('*')
    .order('display_order', { ascending: true })

  if (error) {
    console.error('Error fetching portfolio projects:', error)
    return { data: [], error: error.message || 'Failed to fetch portfolio projects' }
  }

  return { data: data || [] }
}

/**
 * Admin-only portfolio loader (includes drafts, archived items, and config fields).
 */
export async function getPortfolioProjects() {
  const { data } = await getAdminPortfolioProjects()
  return data
}

export async function getPortfolioProject(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return null
  }

  const { data, error } = await auth.supabase
    .from('portfolio_projects')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching portfolio project:', error)
    return null
  }

  return data
}

export async function createPortfolioProject(values: PortfolioFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = portfolioSchema.safeParse(values)
  if (!parsed.success) {
    const firstError = parsed.error.issues?.[0]?.message || 'Invalid form data'
    return { error: firstError }
  }

  const { id: _id, ...dataToInsert } = parsed.data
  void _id
  if (typeof dataToInsert.case_study_body === 'string') {
    dataToInsert.case_study_body = sanitizeRichHtml(dataToInsert.case_study_body)
  }

  const { data, error } = await auth.supabase
    .from('portfolio_projects')
    .insert([dataToInsert])
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin/portfolio')
  revalidatePath('/portfolio')
  revalidatePath('/')
  return { data }
}

export async function updatePortfolioProject(id: string, values: PortfolioFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = portfolioSchema.safeParse(values)
  if (!parsed.success) {
    const firstError = parsed.error.issues?.[0]?.message || 'Invalid form data'
    return { error: firstError }
  }

  const { data: existing } = await auth.supabase
    .from('portfolio_projects')
    .select('cover_image_url')
    .eq('id', id)
    .maybeSingle()

  const { id: _id, ...dataToUpdate } = parsed.data
  void _id
  if (typeof dataToUpdate.case_study_body === 'string') {
    dataToUpdate.case_study_body = sanitizeRichHtml(dataToUpdate.case_study_body)
  }

  const { data, error } = await auth.supabase
    .from('portfolio_projects')
    .update(dataToUpdate)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  if (existing?.cover_image_url && existing.cover_image_url !== parsed.data.cover_image_url) {
    await deleteStorageFileByUrl(auth.supabase, existing.cover_image_url)
  }

  revalidatePath('/admin/portfolio')
  revalidatePath('/portfolio')
  revalidatePath('/')
  return { data }
}

export async function deletePortfolioProject(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: existing } = await auth.supabase
    .from('portfolio_projects')
    .select('cover_image_url')
    .eq('id', id)
    .maybeSingle()

  const { error } = await auth.supabase
    .from('portfolio_projects')
    .delete()
    .eq('id', id)

  if (error) {
    return { error: error.message }
  }

  if (existing?.cover_image_url) {
    await deleteStorageFileByUrl(auth.supabase, existing.cover_image_url)
  }

  revalidatePath('/admin/portfolio')
  revalidatePath('/portfolio')
  revalidatePath('/')
  return { success: true }
}

export async function reorderPortfolioProjects(items: { id: string; display_order: number }[]) {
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
        .from('portfolio_projects')
        .update({ display_order: item.display_order })
        .eq('id', item.id)
    )
  )

  const failed = results.find((r) => r.error)
  if (failed?.error) {
    console.error('Error reordering portfolio projects:', failed.error)
    return { error: failed.error.message || 'Failed to reorder portfolio projects' }
  }

  revalidatePath('/admin/portfolio')
  revalidatePath('/portfolio')
  revalidatePath('/')
  return { success: true }
}
