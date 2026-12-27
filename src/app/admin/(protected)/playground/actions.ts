'use server'

import { playgroundAppSchema, PlaygroundAppFormValues } from '@/lib/validations/playground'
import { requireAdmin } from '@/lib/auth/admin'
import { reorderAdminTableItems } from '@/lib/server/reorder'
import {
  buildNoRowsAffectedError,
  formatMutationError,
  updateAdminRowStatus,
} from '@/lib/server/adminMutations'
import { CACHE_TAGS, invalidatePublicTags } from '@/lib/data/cacheTags'
import { revalidatePath } from 'next/cache'

const ICON_MAP_SETTING_KEY = 'playground_app_icons'
type SupabaseLike = NonNullable<Awaited<ReturnType<typeof requireAdmin>>['supabase']>

async function readPlaygroundIconMap(supabase: SupabaseLike): Promise<Record<string, string>> {
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('setting_value')
      .eq('setting_key', ICON_MAP_SETTING_KEY)
      .maybeSingle()

    if (!error && data?.setting_value && typeof data.setting_value === 'object') {
      return data.setting_value as Record<string, string>
    }
  } catch {
    // Gracefully return empty map
  }
  return {}
}

async function writePlaygroundIconEntry(
  supabase: SupabaseLike,
  appId: string,
  iconName?: string | null
) {
  try {
    const currentMap = await readPlaygroundIconMap(supabase)
    const nextMap = { ...currentMap }
    const clean = (iconName || '').trim()
    if (clean) {
      nextMap[appId] = clean
    } else {
      delete nextMap[appId]
    }
    await supabase.from('site_settings').upsert(
      {
        setting_key: ICON_MAP_SETTING_KEY,
        setting_value: nextMap,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'setting_key' }
    )
  } catch (err) {
    console.error('Error persisting playground icon preference:', err)
  }
}

function isMissingIconColumnError(message?: string | null): boolean {
  const lower = (message || '').toLowerCase()
  return lower.includes('icon_name') && (lower.includes('column') || lower.includes('schema cache'))
}

export async function getPlaygroundApps() {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const [{ data, error }, iconMap] = await Promise.all([
    auth.supabase
      .from('playground_apps')
      .select('*')
      .order('display_order', { ascending: true }),
    readPlaygroundIconMap(auth.supabase),
  ])

  if (error) {
    console.error('Error fetching playground apps:', error)
    return { error: 'Failed to fetch playground apps' }
  }

  const hydrated = (data || []).map((row) => ({
    ...row,
    icon_name: (row as { icon_name?: string | null }).icon_name || iconMap[row.id] || '',
  }))

  return { data: hydrated }
}

export async function getPlaygroundApp(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const [{ data, error }, iconMap] = await Promise.all([
    auth.supabase.from('playground_apps').select('*').eq('id', id).single(),
    readPlaygroundIconMap(auth.supabase),
  ])

  if (error) {
    console.error('Error fetching playground app:', error)
    return { error: 'Failed to fetch playground app' }
  }

  return {
    data: data
      ? {
          ...data,
          icon_name: (data as { icon_name?: string | null }).icon_name || iconMap[data.id] || '',
        }
      : data,
  }
}

export async function createPlaygroundApp(data: PlaygroundAppFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = playgroundAppSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid playground app data' }
  }

  const validatedData = parsed.data
  const basePayload = {
    title: validatedData.title,
    description: validatedData.description,
    category: validatedData.category,
    embed_url: validatedData.embed_url,
    status: validatedData.status,
    display_order: validatedData.display_order,
  }

  let insertResult = await auth.supabase
    .from('playground_apps')
    .insert([{ ...basePayload, icon_name: validatedData.icon_name || null }])
    .select('id')
    .single()

  if (insertResult.error && isMissingIconColumnError(insertResult.error.message)) {
    insertResult = await auth.supabase
      .from('playground_apps')
      .insert([basePayload])
      .select('id')
      .single()
  }

  if (insertResult.error) {
    console.error('Error creating playground app:', insertResult.error)
    return { error: formatMutationError('Failed to create playground app', insertResult.error) }
  }

  if (!insertResult.data) {
    return { error: buildNoRowsAffectedError('Creating playground app') }
  }

  const createdId = insertResult.data?.id || null
  if (createdId && validatedData.icon_name) {
    await writePlaygroundIconEntry(auth.supabase, createdId, validatedData.icon_name)
  }

  invalidatePublicTags(CACHE_TAGS.playground)
  revalidatePath('/admin/playground')
  revalidatePath('/playground')
  return { success: true }
}

export async function updatePlaygroundApp(id: string, data: PlaygroundAppFormValues) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const parsed = playgroundAppSchema.safeParse(data)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || 'Invalid playground app data' }
  }

  const validatedData = parsed.data
  const basePayload = {
    title: validatedData.title,
    description: validatedData.description,
    category: validatedData.category,
    embed_url: validatedData.embed_url,
    status: validatedData.status,
    display_order: validatedData.display_order,
  }

  let res = await auth.supabase
    .from('playground_apps')
    .update({ ...basePayload, icon_name: validatedData.icon_name || null })
    .eq('id', id)
    .select('id')

  if (res.error && isMissingIconColumnError(res.error.message)) {
    res = await auth.supabase
      .from('playground_apps')
      .update(basePayload)
      .eq('id', id)
      .select('id')
  }

  if (res.error) {
    console.error('Error updating playground app:', res.error)
    return { error: formatMutationError('Failed to update playground app', res.error) }
  }

  if (!res.data || res.data.length === 0) {
    return { error: buildNoRowsAffectedError('Updating playground app') }
  }

  await writePlaygroundIconEntry(auth.supabase, id, validatedData.icon_name || '')

  invalidatePublicTags(CACHE_TAGS.playground)
  revalidatePath('/admin/playground')
  revalidatePath('/playground')
  return { success: true }
}

export async function deletePlaygroundApp(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) {
    return { error: 'Unauthorized' }
  }

  const { data: deleted, error } = await auth.supabase
    .from('playground_apps')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) {
    console.error('Error deleting playground app:', error)
    return { error: formatMutationError('Failed to delete playground app', error) }
  }

  if (!deleted || deleted.length === 0) {
    return { error: buildNoRowsAffectedError('Deleting playground app') }
  }

  await writePlaygroundIconEntry(auth.supabase, id, '')

  invalidatePublicTags(CACHE_TAGS.playground)
  revalidatePath('/admin/playground')
  revalidatePath('/playground')
  return { success: true }
}

export async function updatePlaygroundOrder(items: { id: string; display_order: number }[]) {
  return reorderAdminTableItems({
    table: 'playground_apps',
    items,
    revalidatePaths: ['/admin/playground', '/playground'],
    tags: [CACHE_TAGS.playground],
  })
}

export async function setPlaygroundAppStatus(
  id: string,
  status: 'published' | 'draft' | 'archived'
) {
  return updateAdminRowStatus({
    table: 'playground_apps',
    id,
    status,
    revalidatePaths: ['/admin/playground', '/playground'],
    tags: [CACHE_TAGS.playground],
  })
}

export async function duplicatePlaygroundApp(id: string) {
  const auth = await requireAdmin()
  if (auth.error || !auth.supabase) return { error: 'Unauthorized' }

  const [{ data: src, error: fetchError }, iconMap] = await Promise.all([
    auth.supabase.from('playground_apps').select('*').eq('id', id).single(),
    readPlaygroundIconMap(auth.supabase),
  ])

  if (fetchError || !src) return { error: 'Voice agent not found' }

  const iconName = (src as { icon_name?: string | null }).icon_name || iconMap[src.id] || ''
  const basePayload = {
    title: `${src.title || 'Voice Agent'} (Copy)`,
    description: src.description || '',
    category: src.category || 'Sales',
    embed_url: src.embed_url || '',
    status: 'draft',
    display_order: (typeof src.display_order === 'number' ? src.display_order : 0) + 1,
  }

  let insertResult = await auth.supabase
    .from('playground_apps')
    .insert([{ ...basePayload, icon_name: iconName || null }])
    .select('*')
    .single()

  if (insertResult.error && isMissingIconColumnError(insertResult.error.message)) {
    insertResult = await auth.supabase
      .from('playground_apps')
      .insert([basePayload])
      .select('*')
      .single()
  }

  if (insertResult.error || !insertResult.data) {
    return { error: 'Failed to duplicate voice agent' }
  }

  if (iconName) {
    await writePlaygroundIconEntry(auth.supabase, insertResult.data.id, iconName)
  }

  invalidatePublicTags(CACHE_TAGS.playground)
  revalidatePath('/admin/playground')
  revalidatePath('/playground')
  return {
    success: true,
    data: { ...insertResult.data, icon_name: iconName },
  }
}
